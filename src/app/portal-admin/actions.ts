import "server-only";

import {createHmac, randomInt, randomUUID} from "node:crypto";
import {z} from "zod";
import {
  authFailure, canReadIntake, getStaffIdentity, intakeRecoveryAdmin,
  intakeRecoveryAuth, intakeStaffAuth, maskStaffEmail, staffSessionPolicy, type StaffIdentity,
} from "@/lib/intake-staff";
import {sendStaffSignInCode} from "@/lib/staff-sign-in-mail";
import {staffResetUrl} from "./reset-url";
import type {AuthState} from "./auth-state";

const email = z.email().max(254);
const password = z.string().min(1).max(256);
const code = z.string().trim().regex(/^\d{6}$/);
const recoveryCode = z.string().trim().regex(/^\d{6,10}$/);
const unavailable = "The staff inbox is temporarily unavailable. Try again in a few minutes.";
const limited = "Too many attempts. Wait a few minutes before trying again.";
const invalid = "Couldn’t sign in. Check your email and password, or reset your password.";

function serviceFailure(kind: AuthState["kind"], failure: "unavailable" | "limited"): AuthState {
  return failure === "limited"
    ? {kind, message: limited, status: 429}
    : {kind, message: unavailable, status: 503};
}

export async function staffSignIn(fields: FormData): Promise<AuthState> {
  const credentials = z.object({email, password}).safeParse(Object.fromEntries(fields));
  if (!credentials.success) return {kind: "sign-in", message: invalid};
  const auth = await intakeStaffAuth(true);
  if (!auth) return serviceFailure("sign-in", "unavailable");

  try {
    const {data, error} = await auth.auth.signInWithPassword(credentials.data);
    if (error || !data.session) {
      const failure = authFailure(error);
      return failure === "invalid" ? {kind: "sign-in", message: invalid} : serviceFailure("sign-in", failure);
    }
    const staff = await getStaffIdentity(auth, data.session.access_token);
    if (staff.kind === "staff") {
      return issueEmailCode(staff);
    }
    await auth.auth.signOut({scope: "local"});
    return staff.kind === "denied" ? {kind: "sign-in", message: invalid} :
      serviceFailure("sign-in", staff.kind === "limited" ? "limited" : "unavailable");
  } catch {
    return serviceFailure("sign-in", "unavailable");
  }
}

function codeDigest(staff: StaffIdentity, token: string) {
  const secret = process.env.STAFF_SIGNIN_CODE_KEY;
  if (!secret || !/^[A-Za-z0-9_-]{43}$/.test(secret)) return null;
  const key = Buffer.from(secret, "base64url");
  if (key.byteLength !== 32) return null;
  return createHmac("sha256", key).update(`${staff.accountId}:${staff.sessionId}:${token}`).digest("hex");
}

function emailChallenge(staff: StaffIdentity, options?: Omit<AuthState, "kind" | "destination">): AuthState {
  return {kind: "challenge", destination: maskStaffEmail(staff.email), ...options};
}

async function issueEmailCode(staff: StaffIdentity): Promise<AuthState> {
  const id = randomUUID();
  const notSent = "Couldn’t send a sign-in code. Wait a moment, then request another code.";
  for (let attempt = 0; attempt < 3; attempt++) {
    const token = String(randomInt(1_000_000)).padStart(6, "0");
    const digest = codeDigest(staff, token);
    if (!digest) return emailChallenge(staff, {status: 503, message: notSent});
    const issued = await staffSessionPolicy(staff, "issue", {id, digest});
    if (issued.kind === "collision") continue;
    if (issued.kind === "expired") return failedIdentity("expired");
    if (issued.kind === "already_verified") return {kind: "complete"};
    if (issued.kind === "limited") {
      const current = await staffSessionPolicy(staff, "check");
      return emailChallenge(staff, {
        sent: current.kind === "challenge" && current.sent,
        status: 429, message: "Wait before requesting another sign-in code.", retryAt: issued.retryAt,
      });
    }
    if (issued.kind !== "issued") return emailChallenge(staff, {status: 503, message: notSent});

    if (await sendStaffSignInCode(staff.email, token)) {
      const delivered = await staffSessionPolicy(staff, "confirm_delivery", {id});
      if (delivered.kind === "sent") return emailChallenge(staff, {sent: true, retryAt: issued.retryAt});
    }
    return emailChallenge(staff, {status: 503, message: notSent, retryAt: issued.retryAt});
  }
  return emailChallenge(staff, {status: 503, message: notSent});
}

export async function resendStaffEmailCode(): Promise<AuthState> {
  const staff = await getStaffIdentity(await intakeStaffAuth(true));
  return staff.kind === "staff" ? issueEmailCode(staff) : failedIdentity(staff.kind);
}

export function submitStaffEmailCode(fields: FormData) {
  return fields.get("intent") === "resend" ? resendStaffEmailCode() : verifyStaffEmailCode(fields);
}

export async function verifyStaffEmailCode(fields: FormData): Promise<AuthState> {
  const staff = await getStaffIdentity(await intakeStaffAuth(true));
  if (staff.kind !== "staff") return failedIdentity(staff.kind);
  const token = code.safeParse(fields.get("code"));
  if (!token.success) return emailChallenge(staff, {message: "Enter the six-digit code from your email."});
  const digest = codeDigest(staff, token.data);
  if (!digest) return emailChallenge(staff, {status: 503, message: unavailable});
  const result = await staffSessionPolicy(staff, "verify", {digest});
  if (result.kind === "verified") return {kind: "complete"};
  if (result.kind === "expired") return failedIdentity("expired");
  if (result.kind === "limited") {
    return emailChallenge(staff, {status: 429, retryAt: result.retryAt, message: "Too many incorrect codes. Wait, then request a new code."});
  }
  if (result.kind === "unavailable") return emailChallenge(staff, {status: 503, message: unavailable});
  const current = await staffSessionPolicy(staff, "check");
  if (current.kind === "authorized") return {kind: "complete"}; // A previous response may have been lost after consumption.
  return emailChallenge(staff, {
    sent: current.kind === "challenge" ? current.sent : undefined,
    retryAt: current.kind === "challenge" ? current.retryAt : undefined,
    message: "That code is incorrect or expired. Use the latest email or request a new code.",
  });
}

function failedIdentity(kind: string): AuthState {
  if (kind === "denied") return {kind: "denied", message: "This account doesn’t have access to the staff inbox. Contact your ChromaPages administrator."};
  if (kind === "limited" || kind === "unavailable") return serviceFailure("sign-in", kind);
  return {kind: "sign-in", message: "Your session ended. Sign in again to continue."};
}

export async function requestStaffReset(fields: FormData): Promise<AuthState> {
  const address = email.safeParse(fields.get("email"));
  const auth = intakeRecoveryAuth();
  const redirectTo = staffResetUrl();
  if (!auth || !redirectTo) return {kind: "reset", message: "Online password reset is unavailable. Contact your ChromaPages administrator."};
  if (address.success) {
    // All provider outcomes use the same public response, including a throttled account.
    await auth.auth.resetPasswordForEmail(address.data, {redirectTo}).catch(() => {});
  }
  return {kind: "reset", message: "If this account can receive a reset code, we’ll send one. Check your inbox and spam folder."};
}

export async function setStaffPassword(fields: FormData): Promise<AuthState> {
  const input = z.object({
    email, code: recoveryCode, password: z.string().min(15).max(256), repeatPassword: password,
  }).safeParse(Object.fromEntries(fields));
  if (!input.success || input.data.password !== input.data.repeatPassword) {
    return {kind: "reset", message: "Enter the emailed code and matching passwords of at least 15 characters."};
  }
  const recovery = intakeRecoveryAuth();
  const admin = intakeRecoveryAdmin();
  if (!recovery || !admin || !staffResetUrl()) return {kind: "reset", message: unavailable};

  try {
    // This isolated client never writes a recovery token to the browser’s staff cookies.
    const {data, error} = await recovery.auth.verifyOtp({type: "recovery", email: input.data.email, token: input.data.code});
    if (error || !data.session || !data.user) {
      const failure = authFailure(error);
      return {kind: "reset", message: failure === "limited" ? limited : failure === "unavailable"
        ? unavailable : "That reset code didn’t work. Request a new one and try again."};
    }
    const allowed = await canReadIntake(data.user);
    if (allowed !== true) {
      await recovery.auth.signOut({scope: "local"});
      return {kind: "reset", message: allowed === false ? "That reset code didn’t work. Contact your ChromaPages administrator." : unavailable};
    }
    const auth = await intakeStaffAuth(true);
    const browserClaims = await auth?.auth.getClaims();
    const sameAccount = browserClaims?.data?.claims.sub === data.user.id;
    // GoTrue's admin password update enforces provider password policy and revokes every session.
    const {error: updateError} = await admin.auth.admin.updateUserById(data.user.id, {password: input.data.password});
    if (updateError) {
      await recovery.auth.signOut({scope: "local"});
      return {kind: "reset", message: "Couldn’t change the password. Request a new code and try a different password. Contact your administrator if this continues."};
    }
    if (sameAccount) await auth?.auth.signOut({scope: "local"}).catch(() => {});
    return {kind: "reset-done", message: "Password changed. Sign in again with your new password and a new email code."};
  } catch {
    return {kind: "reset", message: unavailable};
  }
}

export function cancelStaffSignIn(): Promise<AuthState> {
  return signOutStaff();
}

export async function signOutStaff(expectedAccount?: string): Promise<AuthState> {
  const auth = await intakeStaffAuth(true);
  try {
    if (auth && expectedAccount) {
      const {data, error} = await auth.auth.getClaims();
      if (error || data?.claims.sub !== expectedAccount) {
        return {kind: "sign-in", message: "This staff session changed. Reload the page and try again."};
      }
    }
    if (auth && !(await auth.auth.signOut({scope: "local"})).error) return {kind: "sign-in"};
  } catch {
    // Keep the cancellation state visible if the provider cannot confirm it.
  }
  return {kind: "sign-in", message: "Couldn’t confirm sign-out. Close this tab and try again."};
}
