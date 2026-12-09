import {randomUUID} from "node:crypto";
import Link from "next/link";
import {notFound} from "next/navigation";
import {clientSession, portalId, portalPage, portalReplies, portalRequests, portalRows} from "@/lib/client-portal";
import {MessageForm} from "../../PortalForms";
import {PageLinks, RequestThread, workspaceLink, workspacePageSize} from "../../Workspace";
import {postClientReply} from "../../actions";

export default async function ClientRequest({params, searchParams}: {
  params: Promise<{id: string}>; searchParams: Promise<{page?: string}>;
}) {
  const id = portalId((await params).id);
  const page = portalPage((await searchParams).page);
  const path = `/portal/requests/${id}`;
  const {db} = await clientSession(page === 1 ? path : `${path}?page=${page}`);
  const offset = (page - 1) * workspacePageSize;
  const [request, replies] = await Promise.all([
    db.from(portalRequests).select("project_id,title,description,status,reference,created_at").eq("id", id).maybeSingle(),
    db.from(portalReplies).select("id,sender,body,created_at").eq("request_id", id)
      .order("created_at", {ascending: false}).order("id", {ascending: false}).range(offset, offset + workspacePageSize),
  ]);
  if (request.error) throw new Error("Could not load the request.");
  if (!request.data) notFound();
  const rows = portalRows(replies);
  const draftId = randomUUID();
  return (
    <>
      <Link className={workspaceLink} href={`/portal/projects/${request.data.project_id}`}>Back to project</Link>
      <RequestThread request={request.data} replies={rows.slice(0, workspacePageSize).reverse()}>
        <PageLinks path={path} page={page} hasMore={rows.length > workspacePageSize} />
        <MessageForm key={draftId} action={postClientReply.bind(null, id)} draftId={draftId} label="Send reply" />
      </RequestThread>
    </>
  );
}
