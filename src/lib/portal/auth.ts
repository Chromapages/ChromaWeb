import "server-only";

import {cache} from "react";

import {getPortalSession} from "./membership";
import {loadPortal} from "./repository";
import {portalAuth} from "./supabase";

export const getPortalContext = cache(async () => {
  const auth = await portalAuth();
  if (!auth) return null;

  const {data: {user}} = await auth.auth.getUser();
  if (!user?.email || !user.email_confirmed_at || user.is_anonymous) return null;

  const portal = await loadPortal();
  const session = getPortalSession(portal.store, {id: user.id, email: user.email});
  return session ? {...portal, session} : null;
});

export const getCurrentSession = async () => (await getPortalContext())?.session ?? null;
