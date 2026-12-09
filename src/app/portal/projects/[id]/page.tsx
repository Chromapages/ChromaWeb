import {randomUUID} from "node:crypto";
import Link from "next/link";
import {notFound} from "next/navigation";
import {clientSession, portalId, portalPage, portalProjects, portalRequests, portalRows} from "@/lib/client-portal";
import {MessageForm} from "../../PortalForms";
import {PageLinks, RequestList, workspaceHeading, workspaceLink, workspacePageSize} from "../../Workspace";
import {submitClientRequest} from "../../actions";

export default async function ClientProject({params, searchParams}: {
  params: Promise<{id: string}>; searchParams: Promise<{page?: string}>;
}) {
  const id = portalId((await params).id);
  const page = portalPage((await searchParams).page);
  const path = `/portal/projects/${id}`;
  const {db} = await clientSession(page === 1 ? path : `${path}?page=${page}`);
  const offset = (page - 1) * workspacePageSize;
  const [project, requests] = await Promise.all([
    db.from(portalProjects).select("id,name").eq("id", id).maybeSingle(),
    db.from(portalRequests).select("id,title,status,reference,created_at").eq("project_id", id)
      .order("reference", {ascending: false}).range(offset, offset + workspacePageSize),
  ]);
  if (project.error) throw new Error("Could not load the project.");
  if (!project.data) notFound();
  const rows = portalRows(requests);
  const draftId = randomUUID();
  return (
    <>
      <Link className={workspaceLink} href="/portal">Your projects</Link>
      <header className="grid gap-2">
        <h1 className={workspaceHeading}>{project.data.name}</h1>
        <p>Send a request or check progress here.</p>
      </header>
      <section aria-labelledby="new-request" className="grid max-w-xl gap-3 border-t border-ink/20 pt-4">
        <h2 id="new-request" className="font-display text-xl font-semibold">New request</h2>
        <p className="text-sm">Include the page or link, what’s happening, and what you’d like changed. Leave out passwords and other secrets.</p>
        <MessageForm key={draftId} action={submitClientRequest.bind(null, id)} draftId={draftId} label="Send request" request />
      </section>
      <section aria-labelledby="requests" className="grid gap-3">
        <h2 id="requests" className="font-display text-xl font-semibold">Requests</h2>
        {rows.length ? <RequestList path="/portal/requests" rows={rows.slice(0, workspacePageSize)} /> : (
          <p>{page === 1 ? "No requests yet. Use the form above to send one." : "No requests on this page."}</p>
        )}
        <PageLinks path={path} page={page} hasMore={rows.length > workspacePageSize} />
      </section>
    </>
  );
}
