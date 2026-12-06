import {NextResponse} from "next/server";
import {z} from "zod";

import {readJsonBody} from "@/lib/http-json";
import {getPortalContext} from "@/lib/portal/auth";
import type {RequestFilters} from "@/lib/portal/dataStore";
import {portalWriteError} from "@/lib/portal/repository";

const createRequestInput = z.object({
  projectId: z.string().min(1).max(200),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(16_000),
  category: z.enum(["service", "bug", "content", "design", "feature", "performance", "other"]),
  priority: z.enum(["low", "normal", "high", "urgent"]),
  businessImpact: z.enum(["low", "medium", "high", "critical"]),
  affectedUrl: z.url({protocol: /^https?$/}).max(2048).optional(),
  bugDetails: z.object({
    expectedBehavior: z.string().max(4000),
    actualBehavior: z.string().max(4000),
    reproductionSteps: z.string().max(4000),
    deviceBrowser: z.string().max(500).optional(),
  }).optional(),
  desiredDate: z.iso.date().optional(),
});

export const GET = async (request: Request): Promise<NextResponse> => {
  const portal = await getPortalContext();
  if (!portal) {
    return NextResponse.json({error: "Unauthenticated"}, {status: 401});
  }
  const {session, store} = portal;

  const {searchParams} = new URL(request.url);
  const isStaffWorkspace = searchParams.get("view") === "admin" && (session.isStaff || session.isStudioAdmin);

  const filters: RequestFilters & {organizationId?: string} = {
    projectId: searchParams.get("projectId") || undefined,
    status: (searchParams.get("status") as RequestFilters["status"]) || undefined,
    category: (searchParams.get("category") as RequestFilters["category"]) || undefined,
    priority: (searchParams.get("priority") as RequestFilters["priority"]) || undefined,
    assigneeId: searchParams.get("assigneeId") || undefined,
    searchQuery: searchParams.get("q") || undefined,
    organizationId: searchParams.get("orgId") || undefined,
  };

  if (isStaffWorkspace) {
    const staffRequests = store.getAllRequestsForStaff(filters);
    return NextResponse.json({requests: staffRequests});
  }

  // Client view: strictly scoped to current organization
  const clientRequests = store.getRequests(session.organizationId, filters);
  return NextResponse.json({requests: clientRequests});
};

export const POST = async (request: Request): Promise<NextResponse> => {
  const portal = await getPortalContext();
  if (!portal) {
    return NextResponse.json({error: "Unauthenticated"}, {status: 401});
  }
  const {session, store, save} = portal;

  try {
    const body = await readJsonBody(request);
    if (!body.ok) return NextResponse.json({error: body.message}, {status: body.status});
    const input = createRequestInput.safeParse(body.value);
    if (!input.success) return NextResponse.json({error: "Invalid request details."}, {status: 400});

    const orgId = session.organizationId;
    if (!store.getProjectById(orgId, input.data.projectId)) {
      return NextResponse.json({error: "Project not found."}, {status: 404});
    }
    const newRequest = store.createRequest(orgId, input.data, session);
    await save();

    return NextResponse.json({success: true, request: newRequest}, {status: 201});
  } catch (err: unknown) {
    return portalWriteError(err, "Failed to create request");
  }
};
