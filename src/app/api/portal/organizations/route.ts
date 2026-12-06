import {NextResponse} from "next/server";

import {getPortalContext} from "@/lib/portal/auth";
import {portalWriteError} from "@/lib/portal/repository";

export const GET = async (request: Request): Promise<NextResponse> => {
  const portal = await getPortalContext();
  if (!portal) {
    return NextResponse.json({error: "Unauthenticated"}, {status: 401});
  }
  const {session, store} = portal;

  const {searchParams} = new URL(request.url);
  const listAll = searchParams.get("all") === "true";

  if (listAll && (session.isStaff || session.isStudioAdmin)) {
    const orgs = store.getOrganizations();
    return NextResponse.json({organizations: orgs, staff: store.getStaff()});
  }

  const orgId = searchParams.get("orgId") || session.organizationId;
  if (!session.isStudioAdmin && orgId !== session.organizationId) {
    return NextResponse.json({error: "Access denied"}, {status: 403});
  }
  const org = store.getOrganizationById(orgId);
  const projects = store.getProjects(orgId);
  const members = store.getOrganizationMemberships(orgId);

  return NextResponse.json({
    organization: org,
    projects,
    members,
  });
};

export const POST = async (request: Request): Promise<NextResponse> => {
  const portal = await getPortalContext();
  if (!portal) {
    return NextResponse.json({error: "Unauthenticated"}, {status: 401});
  }
  const {session, store, save} = portal;

  try {
    const body = (await request.json()) as {
      action: string;
      organizationId?: string;
      name?: string;
      domain?: string;
    };

    if (body.action === "switch") {
      if (!body.organizationId) {
        return NextResponse.json({error: "Organization ID is required"}, {status: 400});
      }
      if (!store.switchOrganization(session.uid, body.organizationId)) {
        return NextResponse.json({error: "Access denied"}, {status: 403});
      }
      await save();
      return NextResponse.json({success: true});
    }

    if (body.action === "create_project") {
      if (!body.name?.trim()) {
        return NextResponse.json({error: "Project name is required"}, {status: 400});
      }
      const targetOrgId = body.organizationId || session.organizationId;
      if (!session.isStaff && !session.isStudioAdmin &&
          (session.role !== "client_owner" || targetOrgId !== session.organizationId)) {
        return NextResponse.json({error: "Access denied"}, {status: 403});
      }
      const newProj = store.createProject(targetOrgId, body.name.trim(), body.domain?.trim());
      await save();
      return NextResponse.json({success: true, project: newProj}, {status: 201});
    }

    if (body.action === "create_org") {
      if (!session.isStudioAdmin) {
        return NextResponse.json({error: "Only studio admins can create organizations"}, {status: 403});
      }
      if (!body.name?.trim()) {
        return NextResponse.json({error: "Organization name is required"}, {status: 400});
      }
      const newOrg = store.createOrganization(body.name.trim(), body.domain?.trim());
      await save();
      return NextResponse.json({success: true, organization: newOrg}, {status: 201});
    }

    return NextResponse.json({error: "Unrecognized action"}, {status: 400});
  } catch (err: unknown) {
    return portalWriteError(err, "Failed organization action");
  }
};
