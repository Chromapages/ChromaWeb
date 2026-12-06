import {describe, expect, it} from "vitest";

import {createDataStore} from "./dataStore";
import {portalFixture} from "./dataStore.fixture";
import {getPortalSession} from "./membership";

const owner = {id: "user-sarah-apex", email: "sarah.jenkins@apexlegal.example.com"};

describe("Portal account authorization", () => {
  it("uses the verified identity ID and current membership, not just email or a stale role", () => {
    const data = portalFixture();
    const store = createDataStore(data);
    expect(getPortalSession(store, owner)?.role).toBe("client_owner");
    expect(getPortalSession(store, {...owner, id: "different-auth-account"})).toBeNull();
    expect(getPortalSession(store, {...owner, email: "changed@example.com"})).toBeNull();
    data.memberships.splice(data.memberships.findIndex((member) => member.userId === owner.id), 1);
    expect(getPortalSession(store, owner)).toBeNull();
  });

  it("does not switch across tenants without access", () => {
    const store = createDataStore(portalFixture());
    expect(store.switchOrganization(owner.id, "org-beacon-wealth")).toBe(false);
    expect(getPortalSession(store, owner)?.organizationId).toBe("org-apex-legal");
    expect(store.switchOrganization("user-devin-admin", "org-beacon-wealth")).toBe(true);
  });

  it("redeems a private token once, for the intended verified email", () => {
    const state = portalFixture();
    const store = createDataStore(state);
    const session = getPortalSession(store, owner)!;
    const invitation = store.createInvitation(session.organizationId, "new@example.com", "client_member", session);
    const token = invitation.tokenPlain!;
    expect(JSON.stringify(state)).not.toContain(token);
    expect(store.getInvitations(session.organizationId)[0]).not.toHaveProperty("tokenHash");
    expect(() => store.acceptInvitation(token, "New user", {id: "new-id", email: "wrong@example.com"})).toThrow();
    const identity = {id: "new-id", email: "new@example.com"};
    store.acceptInvitation(token, "New user", identity);
    expect(() => store.acceptInvitation(token, "New user", identity)).toThrow();
    const reopenedStore = createDataStore(JSON.parse(JSON.stringify(state)));
    expect(getPortalSession(reopenedStore, identity)?.role).toBe("client_member");
  });
});
