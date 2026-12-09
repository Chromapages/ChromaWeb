import type {User} from "@supabase/supabase-js";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";

const {readProfiles, rpc, getSession, getClaims, getUser} = vi.hoisted(() => ({
  readProfiles: vi.fn(), rpc: vi.fn(), getSession: vi.fn(), getClaims: vi.fn(), getUser: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({cookies: vi.fn().mockResolvedValue({getAll: () => []})}));
vi.mock("@supabase/ssr", () => ({createServerClient: () => ({auth: {getSession, getClaims, getUser}})}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({rpc, from: () => ({select: () => ({eq: () => ({single: readProfiles})})})}),
}));
import {canReadIntake, getCurrentIntakeSession, intakeAccessError} from "./intake-staff";

const user = {
  id: "studio-user",
  email: "test@example.test",
  email_confirmed_at: "2026-12-07T00:00:00Z",
  app_metadata: {},
  user_metadata: {},
  aud: "authenticated",
  created_at: "2026-12-07T00:00:00Z",
} satisfies User;
const profile = {
  uid: user.id,
  email: user.email,
  currentOrganizationId: "studio",
  isStaff: true,
  isStudioAdmin: false,
};
const sessionId = "38ffbadf-83bc-4ed9-963a-a71ed18ee6a2";
const claims = {sub: user.id, session_id: sessionId, aal: "aal2", amr: [{method: "password"}, {method: "totp"}]};

describe("Contact staff access", () => {
  beforeEach(() => {
    vi.stubEnv("SUPABASE_URL", "https://example.test");
    vi.stubEnv("SUPABASE_SECRET_KEY", "example");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "example-public");
    readProfiles.mockReset();
    readProfiles.mockResolvedValue({data: {
      users: [profile],
      organizations: [{id: "studio"}],
      memberships: [{organizationId: "studio", userId: user.id, role: "staff"}],
    }});
    rpc.mockReset();
    getSession.mockResolvedValue({data: {session: {access_token: "candidate"}}});
    getClaims.mockResolvedValue({data: {claims}});
    getUser.mockResolvedValue({data: {user}});
  });
  afterEach(() => vi.unstubAllEnvs());

  it.each([["staff", true], ["client", false]])("allows intake reads for a %s membership only with staff access", async (role, expected) => {
    readProfiles.mockResolvedValue({data: {
      users: [profile],
      organizations: [{id: "studio"}],
      memberships: [{organizationId: "studio", userId: user.id, role}],
    }});
    expect(await canReadIntake(user)).toBe(expected);
  });

  it("distinguishes missing or unconfirmed identity from a roster outage", async () => {
    expect(await canReadIntake(null)).toBe(false);
    expect(await canReadIntake({...user, email_confirmed_at: undefined})).toBe(false);
    expect(readProfiles).not.toHaveBeenCalled();
    readProfiles.mockResolvedValue({error: new Error("unavailable")});
    expect(await canReadIntake(user)).toBeNull();
  });

  it("never authorizes unsigned identity, recovery sessions, or removed staff", async () => {
    getClaims.mockResolvedValueOnce({error: {status: 401}});
    expect(await getCurrentIntakeSession()).toEqual({kind: "expired"});
    getClaims.mockResolvedValueOnce({data: {claims: {...claims, amr: [{method: "otp"}, {method: "totp"}]}}});
    expect(await getCurrentIntakeSession()).toEqual({kind: "expired"});
    readProfiles.mockResolvedValueOnce({data: {users: [], organizations: [], memberships: []}});
    expect(await getCurrentIntakeSession()).toEqual({kind: "denied"});
    expect(rpc).not.toHaveBeenCalled();
  });

  it("requires the inbox grant for the current password session even when the provider claims AAL2", async () => {
    rpc.mockResolvedValueOnce({data: {kind: "challenge", sent: false, retryAt: null}});
    let access = await getCurrentIntakeSession();
    expect(rpc).toHaveBeenLastCalledWith("chroma_staff_session", expect.objectContaining({
      operation: "check", auth_session_id: sessionId, account_email: user.email,
    }));
    expect(access).toMatchObject({kind: "challenge", destination: "t•••@example.test"});
    expect(await intakeAccessError(access)?.json()).toEqual({success: false, code: "verification_required"});
    rpc.mockResolvedValueOnce({data: {kind: "authorized", expiresAt: "2026-12-09T15:00:00+00:00"}});
    getClaims.mockResolvedValueOnce({data: {claims: {...claims, aal: "aal1"}}});
    access = await getCurrentIntakeSession();
    expect(intakeAccessError(access)).toBeNull();
    expect(intakeAccessError(access, "another-user")?.status).toBe(403);
    rpc.mockResolvedValueOnce({data: {kind: "expired"}});
    access = await getCurrentIntakeSession();
    expect(intakeAccessError(access)?.status).toBe(401);
    rpc.mockRejectedValueOnce(new Error("offline"));
    expect(intakeAccessError(await getCurrentIntakeSession())?.status).toBe(503);
  });
});
