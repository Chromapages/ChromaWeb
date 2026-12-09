"use server";

import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {z} from "zod";
import {clientPortalEnabled, clientReturnPath} from "@/lib/client-portal-path";
import {clientLoginPath, clientPortalAdmin, clientPortalAuth, readClientSession, portalMembers, portalReplies, portalRequests} from "@/lib/client-portal";

export type PortalActionState = {
  error?: string;
  notice?: string;
  email?: string;
  signIn?: string;
};

const emailAddress = z.string().trim().toLowerCase().pipe(z.email().max(254));
const codeInput = z.string().trim().regex(/^\d{6,10}$/);
const titleInput = z.string().trim().min(1).max(120);
const descriptionInput = z.string().trim().min(1).max(4000);
const replyInput = z.string().trim().min(1).max(2000);
const unavailable = "The workspace is temporarily unavailable. Try again in a moment.";

export async function requestClientCode(_state: PortalActionState, fields: FormData): Promise<PortalActionState> {
  const email = emailAddress.safeParse(fields.get("email"));
  if (!email.success) return {error: "Enter the email address ChromaPages invited."};
  const notice = "If that email has access, we’ll send a sign-in code. Check your inbox and spam folder.";
  if (!clientPortalEnabled()) return {error: unavailable};
  try {
    const auth = await clientPortalAuth(true);
    if (!auth) return {error: unavailable};
    const {data, error} = await clientPortalAdmin().from(portalMembers).select("user_id")
      .eq("email", email.data).is("revoked_at", null).limit(1).maybeSingle();
    if (error) return {error: unavailable};
    if (data) {
      const {error: sendError} = await auth.auth.signInWithOtp({email: email.data, options: {shouldCreateUser: false}});
      if (sendError && (!sendError.status || sendError.status >= 500)) return {error: unavailable};
    }
    return {notice, email: email.data};
  } catch {
    return {error: unavailable};
  }
}

export async function confirmClientCode(_state: PortalActionState, fields: FormData): Promise<PortalActionState> {
  const email = emailAddress.safeParse(fields.get("email"));
  const code = codeInput.safeParse(fields.get("code"));
  if (!email.success || !code.success) return {error: "Enter the invited email and the code from your inbox."};
  if (!clientPortalEnabled()) return {error: unavailable};
  try {
    const auth = await clientPortalAuth(true);
    if (!auth) return {error: unavailable};
    const {data, error} = await auth.auth.verifyOtp({email: email.data, token: code.data, type: "email"});
    if (error?.status === 429) return {error: "Too many attempts. Wait before requesting a new code.", email: email.data};
    if (error || !data.user?.email_confirmed_at) return {error: "That code didn’t work. Try your latest code or request a new one.", email: email.data};
    const membership = await auth.from(portalMembers).select("project_id").limit(1).maybeSingle();
    if (membership.error || !membership.data) {
      await auth.auth.signOut({scope: "local"});
      return {error: membership.error ? unavailable : "That email has no active project. Contact ChromaPages to check your access.", email: email.data};
    }
  } catch {
    return {error: unavailable};
  }
  redirect(clientReturnPath(fields.get("next")));
}

export async function signOutClient(): Promise<PortalActionState> {
  if (!clientPortalEnabled()) return {error: unavailable};
  try {
    const auth = await clientPortalAuth(true);
    if (!auth) return {error: unavailable};
    const {error} = await auth.auth.signOut({scope: "local"});
    if (error) return {error: "Couldn’t sign out. Try again before leaving this device."};
  } catch {
    return {error: "Couldn’t sign out. Try again before leaving this device."};
  }
  redirect("/portal/login");
}

export async function submitClientRequest(projectId: string, _state: PortalActionState, fields: FormData): Promise<PortalActionState> {
  const id = z.uuid().safeParse(fields.get("draftId"));
  const project = z.uuid().safeParse(projectId);
  const title = titleInput.safeParse(fields.get("title"));
  const body = descriptionInput.safeParse(fields.get("description"));
  if (!id.success || !project.success || !title.success || !body.success) {
    return {error: "Enter a short title and describe what you need."};
  }
  if (!clientPortalEnabled()) return {error: unavailable};
  const path = `/portal/projects/${projectId}`;
  try {
    const session = await readClientSession(true);
    if (!session) return {error: "Your session ended. Sign in and return here to send this draft.", signIn: clientLoginPath(path)};
    const {db, user} = session;
    const {error} = await db.from(portalRequests).insert({id: id.data, project_id: projectId, title: title.data, description: body.data});
    if (error) {
      if (error.code !== "23505") return {error: "Couldn’t save your request. Check that you still have access and try again."};
      const existing = await db.from(portalRequests).select("id").eq("id", id.data).eq("project_id", projectId)
        .eq("author_id", user.id).eq("title", title.data).eq("description", body.data).maybeSingle();
      if (existing.error || !existing.data) return {error: "That draft has already been used. Open a new request to send different details."};
    }
  } catch {
    return {error: "Couldn’t confirm the save. Try again to check the same request."};
  }
  revalidatePath(path);
  redirect(`/portal/requests/${id.data}`);
}

export async function postClientReply(requestId: string, _state: PortalActionState, fields: FormData): Promise<PortalActionState> {
  const id = z.uuid().safeParse(fields.get("draftId"));
  const request = z.uuid().safeParse(requestId);
  const body = replyInput.safeParse(fields.get("body"));
  if (!id.success || !request.success || !body.success) return {error: "Enter a message before sending."};
  if (!clientPortalEnabled()) return {error: unavailable};
  const path = `/portal/requests/${requestId}`;
  try {
    const session = await readClientSession(true);
    if (!session) return {error: "Your session ended. Sign in and return here to send this reply.", signIn: clientLoginPath(path)};
    const {db, user} = session;
    const {error} = await db.from(portalReplies).insert({id: id.data, request_id: requestId, body: body.data});
    if (error) {
      if (error.code !== "23505") return {error: "Couldn’t send your reply. Check that you still have access and try again."};
      const existing = await db.from(portalReplies).select("id").eq("id", id.data).eq("request_id", requestId)
        .eq("author_id", user.id).eq("body", body.data).maybeSingle();
      if (existing.error || !existing.data) return {error: "That reply has already been sent. Reload before sending a different reply."};
    }
  } catch {
    return {error: "Couldn’t confirm the reply was sent. Try again to check the same reply."};
  }
  revalidatePath(path);
  redirect(`${path}#discussion`);
}
