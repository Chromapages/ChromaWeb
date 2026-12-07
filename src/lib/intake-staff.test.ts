import type {User} from "@supabase/supabase-js";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";

const {readProfiles} = vi.hoisted(() => ({readProfiles: vi.fn()}));
vi.mock("server-only", () => ({}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({from: () => ({select: () => ({eq: () => ({single: readProfiles})})})}),
}));
import {canReadIntake} from "./intake-staff";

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

describe("Contact staff access", () => {
  beforeEach(() => {
    vi.stubEnv("SUPABASE_URL", "https://example.test");
    vi.stubEnv("SUPABASE_SECRET_KEY", "example");
    readProfiles.mockReset();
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

  it("denies signed-out, unconfirmed, and unavailable accounts", async () => {
    expect(await canReadIntake(null)).toBe(false);
    expect(await canReadIntake({...user, email_confirmed_at: undefined})).toBe(false);
    expect(readProfiles).not.toHaveBeenCalled();
    readProfiles.mockResolvedValue({error: new Error("unavailable")});
    expect(await canReadIntake(user)).toBe(false);
  });
});
