import {redirect} from "next/navigation";
import {z} from "zod";
import {canReadIntake, intakeStaffAuth} from "@/lib/intake-staff";

const credentials = z.object({email: z.email().max(254), password: z.string().min(1).max(256)});

async function signIn(formData: FormData) {
  "use server";
  const input = credentials.safeParse(Object.fromEntries(formData));
  const auth = input.success ? await intakeStaffAuth(true) : null;
  if (input.success && auth) {
    const {data: {user}, error} = await auth.auth.signInWithPassword(input.data);
    if (!error && await canReadIntake(user)) redirect("/portal-admin");
    if (user) await auth.auth.signOut({scope: "local"});
  }
  redirect("/portal-admin/login?notice=invalid");
}

export default async function IntakeSignIn({searchParams}: {searchParams: Promise<{notice?: string}>}) {
  const {notice} = await searchParams;
  return (
    <main id="main-content" className="mx-auto w-full max-w-md px-6 py-20">
      <h1 className="font-display text-3xl font-semibold">Contact inbox</h1>
      <p className="mt-3 text-sm text-slate-300">Sign in with your ChromaPages staff account.</p>
      {notice === "invalid" ? <p role="alert" className="mt-4 text-sm text-red-300">Could not sign in. Check your email and password and confirm you have staff access.</p> : null}
      <form action={signIn} className="mt-7 grid gap-5">
        <label className="grid gap-2">
          Email
          <input name="email" type="email" required autoComplete="username" maxLength={254} className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2" />
        </label>
        <label className="grid gap-2">
          Password
          <input name="password" type="password" required autoComplete="current-password" maxLength={256} className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2" />
        </label>
        <button className="justify-self-start rounded-lg bg-teal px-5 py-2.5 font-semibold text-white" type="submit">Sign in</button>
      </form>
    </main>
  );
}
