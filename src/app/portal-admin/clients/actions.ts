"use server";

import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {z} from "zod";
import {clientPortalStaff, clientStatus, portalMembers, portalProjects, portalReplies, portalRequests} from "@/lib/client-portal";
import type {PortalActionState} from "../../portal/actions";

const projectPage = "/portal-admin/clients";
const cannotSave = "The workspace could not be saved. Try again.";
const projectIdInput = z.uuid();

export async function createClientProject(_state: PortalActionState, fields: FormData): Promise<PortalActionState> {
  const name = z.string().trim().min(1).max(120).safeParse(fields.get("name"));
  const id = projectIdInput.safeParse(fields.get("draftId"));
  if (!name.success || !id.success) return {error: "Enter a project name."};
  const {db} = await clientPortalStaff(true);
  try {
    const {error} = await db.from(portalProjects).insert({id: id.data, name: name.data});
    if (error) {
      if (error.code !== "23505") return {error: cannotSave};
      const existing = await db.from(portalProjects).select("id").eq("id", id.data).eq("name", name.data).maybeSingle();
      if (existing.error || !existing.data) return {error: "This form has already created a project. Reload to start another."};
    }
  } catch {
    return {error: cannotSave};
  }
  revalidatePath(projectPage);
  redirect(`${projectPage}?project=${id.data}`);
}

export async function grantClientAccess(projectId: string, _state: PortalActionState, fields: FormData): Promise<PortalActionState> {
  const email = z.string().trim().toLowerCase().pipe(z.email().max(254)).safeParse(fields.get("email"));
  if (!email.success || !projectIdInput.safeParse(projectId).success) return {error: "Enter the client’s email address."};
  const {db} = await clientPortalStaff(true);
  try {
    const {data: project, error: projectError} = await db.from(portalProjects).select("id").eq("id", projectId).maybeSingle();
    if (projectError) return {error: cannotSave};
    if (!project) return {error: "The project is no longer available."};

    let account = await db.rpc("chroma_client_account", {email_address: email.data});
    if (account.error) return {error: cannotSave};
    let userId = account.data;
    if (!userId) {
      const created = await db.auth.admin.createUser({email: email.data, email_confirm: true});
      userId = created.data.user?.id;
      if (!userId) {
        // A concurrent staff action may have created this Auth account already.
        account = await db.rpc("chroma_client_account", {email_address: email.data});
        if (account.error || !account.data) return {error: "Couldn’t prepare that email for sign-in. Check the address and try again."};
        userId = account.data;
      }
    }
    const {error} = await db.from(portalMembers).upsert({
      project_id: projectId, user_id: userId, email: email.data, revoked_at: null,
    }, {onConflict: "project_id,user_id"});
    if (error) return {error: cannotSave};
  } catch {
    return {error: cannotSave};
  }
  revalidatePath(projectPage);
  return {notice: "Access saved. Share this project link privately. The client will request a code when they sign in."};
}

export async function revokeClientAccess(projectId: string, userId: string): Promise<PortalActionState> {
  if (!projectIdInput.safeParse(projectId).success || !z.uuid().safeParse(userId).success) return {error: "This access link is invalid."};
  const {db} = await clientPortalStaff(true);
  try {
    const {error} = await db.from(portalMembers).update({revoked_at: new Date().toISOString()})
      .eq("project_id", projectId).eq("user_id", userId).is("revoked_at", null);
    if (error) return {error: "Couldn’t remove access. Try again."};
  } catch {
    return {error: "Couldn’t remove access. Try again."};
  }
  revalidatePath(projectPage);
  return {notice: "Access removed."};
}

export async function updateClientStatus(requestId: string, current: string, _state: PortalActionState, fields: FormData): Promise<PortalActionState> {
  const status = clientStatus.safeParse(fields.get("status"));
  const previous = clientStatus.safeParse(current);
  if (!status.success || !previous.success || !z.uuid().safeParse(requestId).success) return {error: "Select a request status."};
  const {db} = await clientPortalStaff(true);
  try {
    const {data, error} = await db.from(portalRequests).update({status: status.data})
      .eq("id", requestId).eq("status", previous.data).select("id").maybeSingle();
    if (error) return {error: "Couldn’t save the status. Try again."};
    if (!data) return {error: "This request changed. Reload it before updating the status."};
  } catch {
    return {error: "Couldn’t save the status. Try again."};
  }
  revalidatePath(`${projectPage}/requests/${requestId}`);
  return {notice: "Status updated."};
}

export async function postStudioReply(requestId: string, _state: PortalActionState, fields: FormData): Promise<PortalActionState> {
  const id = z.uuid().safeParse(fields.get("draftId"));
  const message = z.string().trim().min(1).max(2000).safeParse(fields.get("body"));
  if (!id.success || !message.success || !z.uuid().safeParse(requestId).success) return {error: "Enter a reply before sending."};
  const {db, accountId} = await clientPortalStaff(true);
  try {
    const {error} = await db.from(portalReplies).insert({
      id: id.data, request_id: requestId, body: message.data, author_id: accountId, sender: "studio",
    });
    if (error) {
      if (error.code !== "23505") return {error: "Couldn’t send the reply. Try again."};
      const existing = await db.from(portalReplies).select("id").eq("id", id.data).eq("request_id", requestId)
        .eq("author_id", accountId).eq("sender", "studio").eq("body", message.data).maybeSingle();
      if (existing.error || !existing.data) return {error: "That reply has already been sent. Reload before sending a different reply."};
    }
  } catch {
    return {error: "Couldn’t confirm the reply was sent. Try again to check the same reply."};
  }
  const path = `${projectPage}/requests/${requestId}`;
  revalidatePath(path);
  redirect(`${path}#discussion`);
}
