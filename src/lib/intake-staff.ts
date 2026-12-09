import "server-only";

import {createServerClient, type CookieMethodsServer} from "@supabase/ssr";
import {createClient, type AuthError, type User} from "@supabase/supabase-js";
import {cookies} from "next/headers";
import {z} from "zod";

const staffFetch: typeof fetch = (input, init) =>
  fetch(input, {...init, cache: "no-store", signal: init?.signal ?? AbortSignal.timeout(7_000)});

export function createIntakeStaffAuth(cookies: CookieMethodsServer) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createServerClient(url, key, {
    cookies,
    cookieOptions: {name: "chroma-intake-auth", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production"},
    global: {fetch: staffFetch},
  });
}

function staffClient(key?: string) {
  const url = process.env.SUPABASE_URL;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false},
    global: {fetch: staffFetch},
  });
}

export function intakeRecoveryAuth() {
  return staffClient(process.env.SUPABASE_PUBLISHABLE_KEY);
}

export function intakeRecoveryAdmin() {
  return staffClient(process.env.SUPABASE_SECRET_KEY);
}

export async function intakeStaffAuth(writable = false) {
  const cookieStore = await cookies();
  return createIntakeStaffAuth({
    getAll: () => cookieStore.getAll(),
    setAll: (entries) => {
      if (writable) for (const {name, value, options} of entries) cookieStore.set(name, value, options);
    },
  });
}

type StaffProfiles = {
  users: {uid: string; email: string; currentOrganizationId: string; isStudioAdmin: boolean; isStaff: boolean}[];
  organizations: {id: string}[];
  memberships: {organizationId: string; userId: string; role: string}[];
};

export async function canReadIntake(user: User | null): Promise<boolean | null> {
  if (!user?.email || !user.email_confirmed_at || user.is_anonymous) return false;
  const database = staffClient(process.env.SUPABASE_SECRET_KEY);
  if (!database) return null;
  const {data, error} = await database.from("portal_state")
    .select("users:snapshot->users,organizations:snapshot->organizations,memberships:snapshot->memberships")
    .eq("id", 1).single<StaffProfiles>();
  if (error || !data) return null;

  const profile = data?.users?.find(({uid, email}) => uid === user.id && email.toLowerCase() === user.email?.toLowerCase());
  if (!profile || !data?.organizations?.some(({id}) => id === profile.currentOrganizationId)) return false;
  return profile.isStudioAdmin === true || (profile.isStaff === true && data.memberships?.some((membership) =>
    membership.userId === user.id && membership.organizationId === profile.currentOrganizationId && membership.role === "staff",
  )) === true;
}

export function authFailure(error: AuthError | null) {
  if (error?.status === 429) return "limited";
  if (error && (!error.status || error.status >= 500)) return "unavailable";
  return "invalid";
}

function sessionFailure(error: AuthError | null) {
  if (error?.name === "AuthSessionMissingError") return "expired";
  const failure = authFailure(error);
  return failure === "invalid" ? "expired" : failure;
}

export type StaffIdentity = {accountId: string; sessionId: string; email: string};

export function maskStaffEmail(email: string) {
  const [local, domain] = email.split("@");
  return `${local[0]}•••@${domain}`;
}

const dateTime = z.iso.datetime({offset: true});
const sessionResult = z.discriminatedUnion("kind", [
  z.object({kind: z.literal("expired")}),
  z.object({kind: z.literal("challenge"), sent: z.boolean(), retryAt: dateTime.nullable()}),
  z.object({kind: z.literal("authorized"), expiresAt: dateTime}),
  z.object({kind: z.literal("issued"), retryAt: dateTime}),
  z.object({kind: z.literal("limited"), retryAt: dateTime}),
  z.object({kind: z.enum(["already_verified", "collision", "sent", "verified", "invalid_code"])}),
]);

export async function staffSessionPolicy(
  identity: StaffIdentity,
  operation: "check" | "activity" | "issue" | "verify" | "confirm_delivery",
  challenge?: {digest?: string; id?: string},
) {
  try {
    const database = staffClient(process.env.SUPABASE_SECRET_KEY);
    if (!database) return {kind: "unavailable"} as const;
    const {data, error} = await database.rpc("chroma_staff_session", {
      operation,
      account_id: identity.accountId,
      auth_session_id: identity.sessionId,
      account_email: identity.email,
      digest: challenge?.digest ?? null,
      challenge: challenge?.id ?? null,
    });
    const result = sessionResult.safeParse(data);
    return !error && result.success ? result.data : {kind: "unavailable"} as const;
  } catch {
    return {kind: "unavailable"} as const;
  }
}

export type IntakeAuth = NonNullable<Awaited<ReturnType<typeof intakeStaffAuth>>>;

export async function getStaffIdentity(auth: IntakeAuth | null, suppliedToken?: string) {
  try {
    if (!auth) return {kind: "unavailable"} as const;
    let token = suppliedToken;
    if (!token) {
      // A cookie token is only a candidate. Do not use identity or assurance from getSession().
      const {data, error} = await auth.auth.getSession();
      if (error || !data.session) return {kind: sessionFailure(error)} as const;
      token = data.session.access_token;
    }
    const [claimsResult, userResult] = await Promise.all([auth.auth.getClaims(token), auth.auth.getUser(token)]);
    if (claimsResult.error || userResult.error) {
      const failures = [sessionFailure(claimsResult.error), sessionFailure(userResult.error)];
      if (failures.includes("unavailable")) return {kind: "unavailable"} as const;
      if (failures.includes("limited")) return {kind: "limited"} as const;
      return {kind: "expired"} as const;
    }
    const claims = claimsResult.data?.claims;
    const user = userResult.data.user;
    const sessionId = z.uuid().safeParse(claims?.session_id);
    // Recovery, OTP, and third-party sessions are not staff password sessions.
    if (!user?.email || claims?.sub !== user.id || !sessionId.success ||
        !claims.amr?.some((entry) => (typeof entry === "string" ? entry : entry.method) === "password")) {
      return {kind: "expired"} as const;
    }
    const allowed = await canReadIntake(user);
    if (allowed === null) return {kind: "unavailable"} as const;
    if (!allowed) return {kind: "denied"} as const;
    return {
      kind: "staff",
      accountId: user.id,
      sessionId: sessionId.data,
      email: user.email.toLowerCase(),
    } as const;
  } catch {
    return {kind: "unavailable"} as const;
  }
}

export async function getCurrentIntakeSession(writable = false, operation: "check" | "activity" = "check") {
  const staff = await getStaffIdentity(await intakeStaffAuth(writable));
  if (staff.kind !== "staff") return staff;
  const access = await staffSessionPolicy(staff, operation);
  if (access.kind === "challenge") {
    return {...access, accountId: staff.accountId, destination: maskStaffEmail(staff.email)};
  }
  if (access.kind !== "authorized" && access.kind !== "expired" && access.kind !== "unavailable") {
    return {kind: "unavailable", accountId: staff.accountId} as const;
  }
  return {...access, accountId: staff.accountId};
}

export const staffNoStore = {"Cache-Control": "private, no-store"};

export function intakeAccessError(
  access: Awaited<ReturnType<typeof getCurrentIntakeSession>>,
  expectedAccount?: string | null,
) {
  const switched = expectedAccount && "accountId" in access && expectedAccount !== access.accountId;
  const code = switched ? "denied" : access.kind === "authorized" ? null : access.kind;
  if (!code) return null;
  const status = code === "expired" ? 401 : code === "limited" ? 429 : code === "unavailable" ? 503 : 403;
  const reason = code === "challenge" ? "verification_required" : code;
  return Response.json({success: false, code: reason}, {status, headers: staffNoStore});
}
