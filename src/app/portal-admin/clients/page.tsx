import {randomUUID} from "node:crypto";
import Link from "next/link";
import {notFound} from "next/navigation";
import {clientPortalStaff, portalId, portalMembers, portalPage, portalProjects, portalRequests, portalRows} from "@/lib/client-portal";
import {ConfirmRemoval, PortalForm, portalInput} from "../../portal/PortalForms";
import {PageLinks, RequestList, workspaceHeading, workspaceLink, workspacePageSize} from "../../portal/Workspace";
import {createClientProject, grantClientAccess, revokeClientAccess} from "./actions";

export default async function StaffClientProjects({searchParams}: {searchParams: Promise<{project?: string; page?: string}>}) {
  const {db} = await clientPortalStaff();
  const query = await searchParams;
  const root = "/portal-admin/clients";
  const page = portalPage(query.page);
  const id = query.project ? portalId(query.project) : null;
  const projects = portalRows(await db.from(portalProjects).select("id,name").order("name"));
  const current = projects.find((project) => project.id === id);
  if (id && !current) notFound();
  const offset = (page - 1) * workspacePageSize;
  const [members, requests] = current ? await Promise.all([
    db.from(portalMembers).select("user_id,email").eq("project_id", current.id).is("revoked_at", null).order("email"),
    db.from(portalRequests).select("id,title,status,reference,created_at").eq("project_id", current.id)
      .order("reference", {ascending: false}).range(offset, offset + workspacePageSize),
  ]) : [null, null];
  const draftId = randomUUID();
  return (
    <>
      <nav aria-label="Staff" className="flex flex-wrap gap-x-5">
        <Link className={`${workspaceLink} staff-desktop-only`} href="/portal-admin">Contact inbox</Link>
        {current ? <Link className={workspaceLink} href={root}>All client projects</Link> : null}
      </nav>
      <h1 className={workspaceHeading}>{current?.name ?? "Client projects"}</h1>
      {current && members && requests ? (
        <>
          <section aria-labelledby="access" className="grid max-w-xl gap-3 border-y border-current/20 py-4">
            <h2 id="access" className="font-display text-xl font-semibold">Client access</h2>
            <p>Grant access to an email, then share the project link privately. The client must sign in with a code sent to that email.</p>
            <a className={workspaceLink} href={`/portal/projects/${current.id}`}>Project sign-in link</a>
            <PortalForm action={grantClientAccess.bind(null, current.id)} label="Grant access">
              <label className="grid gap-1.5 font-medium">
                Client email address
                <input autoComplete="off" className={portalInput} maxLength={254} name="email" required spellCheck={false} type="email" />
              </label>
            </PortalForm>
            <ul className="divide-y divide-current/20">
              {portalRows(members).map((member) => (
                <li className="grid gap-1 py-2" key={member.user_id}>
                  <span className="wrap-anywhere">{member.email}</span>
                  <ConfirmRemoval label={member.email} action={revokeClientAccess.bind(null, current.id, member.user_id)} />
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="project-requests" className="grid gap-3">
            <h2 id="project-requests" className="font-display text-xl font-semibold">Requests</h2>
            {portalRows(requests).length ? <RequestList path={`${root}/requests`} rows={portalRows(requests).slice(0, workspacePageSize)} /> : <p>No requests on this page.</p>}
            <PageLinks path={`${root}?project=${current.id}`} page={page} hasMore={portalRows(requests).length > workspacePageSize} />
          </section>
        </>
      ) : (
        <>
          {projects.length ? (
            <ul className="divide-y divide-current/20 border-y border-current/20">
              {projects.map((project) => <li key={project.id}><Link className={workspaceLink} href={`${root}?project=${project.id}`}>{project.name}</Link></li>)}
            </ul>
          ) : <p>No client projects yet. Create one to grant access.</p>}
          <section aria-labelledby="new-project" className="grid max-w-md gap-3">
            <h2 id="new-project" className="font-display text-xl font-semibold">New project</h2>
            <PortalForm key={draftId} action={createClientProject} label="Create project">
              <input name="draftId" type="hidden" value={draftId} />
              <label className="grid gap-1.5 font-medium">
                Project name
                <input autoComplete="off" className={portalInput} maxLength={120} name="name" required />
              </label>
            </PortalForm>
          </section>
        </>
      )}
    </>
  );
}
