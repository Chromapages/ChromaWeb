import Link from "next/link";
import {clientSession, portalProjects, portalRows} from "@/lib/client-portal";
import {ClientSignOut} from "./PortalForms";
import {workspaceHeading} from "./Workspace";

export default async function ClientProjects() {
  const {db, user} = await clientSession("/portal");
  const projects = portalRows(await db.from(portalProjects).select("id,name").order("name"));
  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className={workspaceHeading}>Your projects</h1>
          <p className="mt-2 wrap-anywhere">Signed in as {user.email}</p>
        </div>
        <ClientSignOut />
      </header>
      {projects.length ? (
        <ul className="divide-y divide-ink/20 border-y border-ink/20">
          {projects.map((project) => (
            <li key={project.id}>
              <Link className="block min-h-11 content-center rounded-sm py-3 font-semibold wrap-anywhere underline-offset-4 hover:underline"
                href={`/portal/projects/${project.id}`}>{project.name}</Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>No projects are available for this email. <a className="underline" href="mailto:support@chromapages.com">Email support</a> to check your access.</p>
      )}
    </>
  );
}
