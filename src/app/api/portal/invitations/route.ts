import {NextResponse} from "next/server";
import {z} from "zod";

import {readJsonBody} from "@/lib/http-json";
import {getPortalContext} from "@/lib/portal/auth";
import {portalWriteError} from "@/lib/portal/repository";

export const GET = async (request: Request): Promise<NextResponse> => {
  const portal = await getPortalContext();
  if (!portal) {
    return NextResponse.json({error: "Unauthenticated"}, {status: 401});
  }
  const {session, store} = portal;

  if (session.role !== "client_owner" && !session.isStudioAdmin) {
    return NextResponse.json({error: "Access denied"}, {status: 403});
  }

  const targetOrgId = new URL(request.url).searchParams.get("orgId") || session.organizationId;
  if (!session.isStudioAdmin && targetOrgId !== session.organizationId) {
    return NextResponse.json({error: "Access denied"}, {status: 403});
  }
  const list = store.getInvitations(targetOrgId);
  return NextResponse.json({invitations: list});
};

export const POST = async (request: Request): Promise<NextResponse> => {
  const portal = await getPortalContext();
  if (!portal) {
    return NextResponse.json({error: "Unauthenticated"}, {status: 401});
  }
  const {session, store, save} = portal;

  if (session.role !== "client_owner" && !session.isStudioAdmin) {
    return NextResponse.json({error: "Access denied"}, {status: 403});
  }

  try {
    const json = await readJsonBody(request, 4096);
    if (!json.ok) return NextResponse.json({error: json.message}, {status: json.status});
    const input = z.object({
      email: z.email().max(254).optional(),
      role: z.enum(["client_member", "client_owner", "staff", "studio_admin"]).default("client_member"),
      organizationId: z.string().max(200).optional(),
      action: z.literal("revoke").optional(),
      invitationId: z.string().max(200).optional(),
    }).safeParse(json.value);
    if (!input.success) return NextResponse.json({error: "Invalid invitation details."}, {status: 400});
    const body = input.data;
    const targetOrgId = body.organizationId || session.organizationId;
    if (!session.isStudioAdmin && targetOrgId !== session.organizationId) {
      return NextResponse.json({error: "Access denied"}, {status: 403});
    }

    if (body.action === "revoke") {
      if (!body.invitationId) {
        return NextResponse.json({error: "Invitation ID required"}, {status: 400});
      }
      if (!store.revokeInvitation(targetOrgId, body.invitationId)) {
        return NextResponse.json({error: "Invitation not found."}, {status: 404});
      }
      await save();
      return NextResponse.json({success: true});
    }

    if (!body.email) {
      return NextResponse.json({error: "Email is required"}, {status: 400});
    }

    const role = body.role;

    if (!session.isStudioAdmin && (role === "staff" || role === "studio_admin")) {
      return NextResponse.json({error: "Access denied"}, {status: 403});
    }

    const newInv = store.createInvitation(targetOrgId, body.email, role, session);
    await save();
    return NextResponse.json({success: true, invitation: newInv}, {status: 201});
  } catch (err: unknown) {
    return portalWriteError(err, "Failed to process invitation");
  }
};
