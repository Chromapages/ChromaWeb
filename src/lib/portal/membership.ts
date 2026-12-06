import type {DataStore} from "./dataStore";
import type {PortalSession} from "./types";

export function getPortalSession(store: DataStore, identity: {id: string; email: string}): PortalSession | null {
  const profile = store.getUserProfile(identity.id);
  if (!profile || profile.email.toLowerCase() !== identity.email.toLowerCase()) return null;

  const org = store.getOrganizationById(profile.currentOrganizationId);
  if (!org) return null;

  const membership = store.getMembership(org.id, profile.uid);
  const role = profile.isStudioAdmin ? "studio_admin" : membership?.role;
  if (!role || (role === "studio_admin" && !profile.isStudioAdmin)) return null;

  return {
    uid: profile.uid,
    email: profile.email,
    displayName: profile.displayName,
    role,
    organizationId: org.id,
    organizationName: org.name,
    isStaff: profile.isStudioAdmin || (profile.isStaff && role === "staff"),
    isStudioAdmin: profile.isStudioAdmin,
  };
}
