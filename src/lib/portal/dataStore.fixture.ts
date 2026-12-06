import type {PortalData} from "./dataStore";
import {
  SEED_ESTIMATES, SEED_EVENTS, SEED_INTERNAL_NOTES, SEED_MEMBERSHIPS, SEED_MESSAGES,
  SEED_ORGANIZATIONS, SEED_PROJECTS, SEED_REQUESTS, SEED_USERS,
} from "./seed";

export function portalFixture(): PortalData {
  return structuredClone({
    organizations: SEED_ORGANIZATIONS,
    projects: SEED_PROJECTS,
    users: SEED_USERS,
    memberships: SEED_MEMBERSHIPS,
    invitations: [],
    requests: SEED_REQUESTS,
    messages: SEED_MESSAGES,
    internalNotes: SEED_INTERNAL_NOTES,
    estimates: SEED_ESTIMATES,
    approvals: [],
    events: SEED_EVENTS,
    requestCounter: 1004,
  });
}
