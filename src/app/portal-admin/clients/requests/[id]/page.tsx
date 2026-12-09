import {randomUUID} from "node:crypto";
import Link from "next/link";
import {notFound} from "next/navigation";
import {clientPortalStaff, clientStatuses, portalId, portalPage, portalReplies, portalRequests, portalRows} from "@/lib/client-portal";
import {MessageForm, PortalForm, portalInput} from "../../../../portal/PortalForms";
import {PageLinks, RequestThread, workspaceLink, workspacePageSize} from "../../../../portal/Workspace";
import {postStudioReply, updateClientStatus} from "../../actions";

export default async function StudioClientRequest({params, searchParams}: {
  params: Promise<{id: string}>; searchParams: Promise<{page?: string}>;
}) {
  const {db} = await clientPortalStaff();
  const id = portalId((await params).id);
  const page = portalPage((await searchParams).page);
  const offset = (page - 1) * workspacePageSize;
  const path = `/portal-admin/clients/requests/${id}`;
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
      <Link className={workspaceLink} href={`/portal-admin/clients?project=${request.data.project_id}`}>Back to project</Link>
      <RequestThread request={request.data} replies={rows.slice(0, workspacePageSize).reverse()}>
        <PageLinks path={path} page={page} hasMore={rows.length > workspacePageSize} />
        <MessageForm key={draftId} action={postStudioReply.bind(null, id)} draftId={draftId} label="Send reply to client" />
      </RequestThread>
      <section aria-labelledby="request-status" className="grid max-w-sm gap-3 border-t border-current/20 pt-4">
        <h2 className="font-display text-xl font-semibold" id="request-status">Update status</h2>
        <PortalForm key={request.data.status} action={updateClientStatus.bind(null, id, request.data.status)} label="Save status">
          <label className="grid gap-1.5 font-medium">
            Status visible to the client
            <select className={`${portalInput} bg-slate-950`} defaultValue={request.data.status} name="status">
              {Object.entries(clientStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </PortalForm>
      </section>
    </>
  );
}
