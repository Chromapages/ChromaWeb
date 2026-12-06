import "server-only";

import {createServerClient, type CookieMethodsServer} from "@supabase/ssr";
import {createClient} from "@supabase/supabase-js";
import {cookies} from "next/headers";

export function createPortalAuth(cookies: CookieMethodsServer) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  return createServerClient(url, key, {
    cookies,
    cookieOptions: {httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax"},
    global: {fetch: (input, init) => fetch(input, {...init, cache: "no-store"})},
  });
}

export async function portalAuth(writable = false) {
  const store = await cookies();
  return createPortalAuth({
    getAll: () => store.getAll(),
    setAll: (entries) => {
      if (writable) {
        for (const {name, value, options} of entries) store.set(name, value, options);
      }
    },
  });
}

export function portalDatabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Portal database is not configured.");

  return createClient(url, key, {
    auth: {persistSession: false, autoRefreshToken: false},
    global: {fetch: (input, init) => fetch(input, {...init, cache: "no-store"})},
  });
}
