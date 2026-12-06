import {NextResponse} from "next/server";
import {z} from "zod";

import {readJsonBody} from "@/lib/http-json";
import {getPortalContext} from "@/lib/portal/auth";
import {portalWriteError} from "@/lib/portal/repository";
import {ALLOWED_TRANSITIONS} from "@/lib/portal/workflow";
import type {RequestStatus} from "@/lib/portal/types";

const requestAction = z.object({
  action: z.string().max(100),
  body: z.string().max(16_000).optional(),
  version: z.number().int().positive().optional(),
  reason: z.string().max(4000).optional(),
  notes: z.string().max(4000).optional(),
  scopeSummary: z.string().max(16_000).optional(),
  amountUsd: z.number().nonnegative().optional(),
  estimatedHours: z.number().nonnegative().optional(),
  previewUrl: z.url({protocol: /^https?$/}).max(2048).optional(),
  targetStatus: z.custom<RequestStatus>((value) => typeof value === "string" && Object.hasOwn(ALLOWED_TRANSITIONS, value)).optional(),
  assigneeId: z.string().max(200).optional(),
  priority: z.enum(["low", "normal", "high", "urgent"]).optional(),
  scheduledDate: z.union([z.literal(""), z.iso.date()]).optional(),
  coverage: z.enum(["unreviewed", "included", "additional_estimate", "declined"]).optional(),
});

export const GET = async (
  _request: Request,
  props: {params: Promise<{id: string}>}
): Promise<NextResponse> => {
  const portal = await getPortalContext();
  if (!portal) {
    return NextResponse.json({error: "Unauthenticated"}, {status: 401});
  }
  const {session, store} = portal;

  const {id} = await props.params;

  let portalRequest = store.getRequestById(session.organizationId, id);
  if (!portalRequest && (session.isStaff || session.isStudioAdmin)) {
    portalRequest = store.getRequestByIdForStaff(id);
  }

  if (!portalRequest) {
    return NextResponse.json({error: "Request not found"}, {status: 404});
  }

  const messages = store.getMessages(portalRequest.organizationId, id);
  const estimates = store.getEstimates(portalRequest.organizationId, id);
  const events = store.getEvents(portalRequest.organizationId, id);

  // Internal notes: STRICTLY restricted to staff!
  let internalNotes: unknown[] = [];
  if (session.isStaff || session.isStudioAdmin) {
    internalNotes = store.getInternalNotes(id, session);
  }

  return NextResponse.json({
    request: portalRequest,
    session,
    messages,
    estimates,
    events,
    internalNotes,
    staff: session.isStaff ? store.getStaff() : undefined,
  });
};

export const POST = async (
  request: Request,
  props: {params: Promise<{id: string}>}
): Promise<NextResponse> => {
  const portal = await getPortalContext();
  if (!portal) {
    return NextResponse.json({error: "Unauthenticated"}, {status: 401});
  }
  const {session, store, save} = portal;

  const {id} = await props.params;

  try {
    const json = await readJsonBody(request);
    if (!json.ok) return NextResponse.json({error: json.message}, {status: json.status});
    const parsed = requestAction.safeParse(json.value);
    if (!parsed.success) return NextResponse.json({error: "Invalid request action."}, {status: 400});
    const body = parsed.data;

    let portalRequest = store.getRequestById(session.organizationId, id);
    if (!portalRequest && (session.isStaff || session.isStudioAdmin)) {
      portalRequest = store.getRequestByIdForStaff(id);
    }

    if (!portalRequest) {
      return NextResponse.json({error: "Request not found"}, {status: 404});
    }

    const orgId = portalRequest.organizationId;
    const saved = async (result: Record<string, unknown>) => {
      await save();
      return NextResponse.json({success: true, ...result});
    };

    if (body.action === "send_message") {
      if (!body.body?.trim()) {
        return NextResponse.json({error: "Message body required"}, {status: 400});
      }
      return await saved({message: store.createMessage(orgId, id, body.body.trim(), session)});
    }

    if (body.action === "add_internal_note") {
      if (!body.body?.trim()) {
        return NextResponse.json({error: "Note body required"}, {status: 400});
      }
      return await saved({note: store.createInternalNote(id, body.body.trim(), session)});
    }

    if (body.action === "approve_estimate") {
      if (body.version === undefined) {
        return NextResponse.json({error: "Estimate version required"}, {status: 400});
      }
      return await saved({approval: store.approveEstimate(orgId, id, body.version, session, body.notes)});
    }

    if (body.action === "reject_estimate") {
      if (body.version === undefined || !body.reason?.trim()) {
        return NextResponse.json({error: "Version and reason required"}, {status: 400});
      }
      return await saved({rejection: store.rejectEstimate(orgId, id, body.version, session, body.reason.trim())});
    }

    if (body.action === "create_estimate") {
      if (!body.scopeSummary?.trim()) {
        return NextResponse.json({error: "Scope summary is required"}, {status: 400});
      }
      const est = store.createEstimate(
        id,
        body.scopeSummary.trim(),
        body.amountUsd,
        body.estimatedHours,
        body.notes,
        session
      );
      return await saved({estimate: est});
    }

    if (body.action === "publish_deliverable") {
      if (!body.previewUrl?.trim()) {
        return NextResponse.json({error: "Preview URL required"}, {status: 400});
      }
      return await saved({request: store.publishDeliverable(id, body.previewUrl.trim(), body.notes, session)});
    }

    if (body.action === "approve_deliverable") {
      if (!portalRequest.deliverable || portalRequest.deliverable.version !== body.version) {
        return NextResponse.json({error: "Review the current deliverable before approving."}, {status: 409});
      }
      return await saved({request: store.approveDeliverable(orgId, id, session, body.notes)});
    }

    if (body.action === "request_revision") {
      if (!body.notes?.trim()) {
        return NextResponse.json({error: "Revision notes required"}, {status: 400});
      }
      if (!portalRequest.deliverable || portalRequest.deliverable.version !== body.version) {
        return NextResponse.json({error: "Review the current deliverable before requesting revisions."}, {status: 409});
      }
      return await saved({request: store.requestDeliverableRevision(orgId, id, body.notes.trim(), session)});
    }

    if (body.action === "request_reopen") {
      if (!body.reason?.trim()) {
        return NextResponse.json({error: "Reopening reason required"}, {status: 400});
      }
      return await saved({request: store.requestReopen(orgId, id, body.reason.trim(), session)});
    }

    if (body.action === "update_triage") {
      const updated = store.updateRequestTriage(
        id,
        {
          assigneeId: body.assigneeId,
          priority: body.priority,
          scheduledDate: body.scheduledDate,
          coverage: body.coverage,
        },
        session
      );
      return await saved({request: updated});
    }

    if (body.action === "update_status") {
      if (!body.targetStatus) {
        return NextResponse.json({error: "Target status required"}, {status: 400});
      }
      return await saved({request: store.updateRequestStatus(id, body.targetStatus, session, body.reason)});
    }

    return NextResponse.json({error: "Unrecognized action"}, {status: 400});
  } catch (err: unknown) {
    return portalWriteError(err, "Request action failed");
  }
};
