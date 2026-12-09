import "server-only";

import {createServerClient, type CookieMethodsServer} from "@supabase/ssr";
import {createClient} from "@supabase/supabase-js";
import {cookies} from "next/headers";
import {notFound, redirect} from "next/navigation";
import {z} from "zod";
import {clientPortalEnabled, clientReturnPath} from "./client-portal-path";
import {getCurrentIntakeSession} from "./intake-staff";

const portalFetch: typeof fetch = (input, init) =>
  fetch(input, {...init, cache: "no-store", signal: init?.signal ?? AbortSignal.timeout(7_000)});

export function createClientPortalAuth(cookieMethods: CookieMethodsServer) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createServerClient(url, key, {
    cookies: cookieMethods,
    cookieOptions: {name: "chroma-client-auth", path: "/portal", httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax"},
    global: {fetch: portalFetch},
  });
}

export async function clientPortalAuth(writable = false) {
  const cookieStore = await cookies();
  return createClientPortalAuth({
    getAll: () => cookieStore.getAll(),
    setAll: (entries) => {
      if (writable) for (const {name, value, options} of entries) cookieStore.set(name, value, options);
    },
  });
}

export function clientPortalAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Client workspace storage is unavailable.");
  return createClient(url, key, {auth: {persistSession: false, autoRefreshToken: false}, global: {fetch: portalFetch}});
}

export async function readClientSession(writable = false) {
  if (!clientPortalEnabled()) notFound();
  const db = await clientPortalAuth(writable);
  if (!db) throw new Error("Client sign-in is unavailable.");
  const {data: {user}, error} = await db.auth.getUser();
  if (error && error.name !== "AuthSessionMissingError" && (!error.status || error.status >= 500 || error.status === 429)) {
    throw new Error("Client sign-in could not be checked.");
  }
  return user?.email && user.email_confirmed_at && !user.is_anonymous ? {db, user} : null;
}

export function clientLoginPath(returnTo: string) {
  return `/portal/login?${new URLSearchParams({next: clientReturnPath(returnTo)})}`;
}

export async function clientSession(returnTo: string) {
  const session = await readClientSession();
  if (!session) redirect(clientLoginPath(returnTo));
  return session;
}

export async function clientPortalStaff(writable = false) {
  if (!clientPortalEnabled()) notFound();
  const access = await getCurrentIntakeSession(writable, writable ? "activity" : "check");
  if (access.kind !== "authorized") redirect("/portal-admin/login");
  return {db: clientPortalAdmin(), accountId: access.accountId};
}

export const portalProjects = "chroma_client_projects";
export const portalMembers = "chroma_client_members";
export const portalRequests = "chroma_client_requests";
export const portalReplies = "chroma_client_replies";
export const clientStatuses = {received: "Received", in_progress: "In progress", complete: "Complete"};
export const clientStatus = z.enum(["received", "in_progress", "complete"]);

export function portalId(value: unknown) {
  const parsed = z.uuid().safeParse(value);
  if (!parsed.success) notFound();
  return parsed.data;
}

export function portalPage(value: string | string[] | undefined) {
  return typeof value === "string" && /^[1-9]\d{0,3}$/.test(value) ? Number(value) : 1;
}

export function portalRows<T>({data, error}: {data: T | null; error: unknown}): T {
  if (error || data === null) throw new Error("Could not load the client workspace.");
  return data;
}
