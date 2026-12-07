import "server-only";

import {createServerClient, type CookieMethodsServer} from "@supabase/ssr";
import {createClient, type User} from "@supabase/supabase-js";
import {cookies} from "next/headers";

export function createIntakeStaffAuth(cookies: CookieMethodsServer) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createServerClient(url, key, {
    cookies,
    cookieOptions: {name: "chroma-intake-auth", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production"},
    global: {fetch: (input, init) => fetch(input, {...init, cache: "no-store"})},
  });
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

export async function canReadIntake(user: User | null) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!user?.email || !user.email_confirmed_at || user.is_anonymous || !url || !key) return false;
  const database = createClient(url, key, {
    auth: {persistSession: false, autoRefreshToken: false},
    global: {fetch: (input, init) => fetch(input, {...init, cache: "no-store"})},
  });
  const {data, error} = await database.from("portal_state")
    .select("users:snapshot->users,organizations:snapshot->organizations,memberships:snapshot->memberships")
    .eq("id", 1).single<StaffProfiles>();
  if (error) return false;

  const profile = data?.users?.find(({uid, email}) => uid === user.id && email.toLowerCase() === user.email?.toLowerCase());
  if (!profile || !data?.organizations?.some(({id}) => id === profile.currentOrganizationId)) return false;
  return profile.isStudioAdmin === true || (profile.isStaff === true && data.memberships?.some((membership) =>
    membership.userId === user.id && membership.organizationId === profile.currentOrganizationId && membership.role === "staff",
  )) === true;
}

export async function getCurrentIntakeSession(writable = false) {
  const auth = await intakeStaffAuth(writable);
  if (!auth) return null;
  const {data: {user}} = await auth.auth.getUser();
  return user ? {isStaff: await canReadIntake(user)} : null;
}
