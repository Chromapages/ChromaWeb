import type {Metadata} from "next";
import {redirect} from "next/navigation";
import {clientPortalEnabled} from "@/lib/client-portal-path";
import {getCurrentIntakeSession} from "@/lib/intake-staff";
import {StaffNavigation, StaffWorkspaceHeader} from "../StaffNavigation";
import {StaffInstall} from "../StaffPwa";
import {SignOut} from "./SignOut";

export const metadata: Metadata = {title: "Staff account"};

export default async function StaffAccount() {
  const access = await getCurrentIntakeSession();
  if (access.kind !== "authorized") redirect("/portal-admin/login");

  return <div className="staff-workspace staff-account">
    <StaffWorkspaceHeader />
    <main id="main-content" tabIndex={-1} className="staff-account-main">
      <h1>Account</h1>
      <a className="staff-desktop-only" href="/portal-admin">Back to Contact inbox</a>
      <section aria-labelledby="staff-account-security" className="staff-account-card">
        <h2 id="staff-account-security">Sign-in and security</h2>
        <a href="/portal-admin/reset-password">Reset password</a>
        <a href="/portal-admin/mailbox-recovery">Lost access to your email?</a>
        <SignOut accountId={access.accountId} />
      </section>
      <StaffInstall />
    </main>
    <StaffNavigation section="account" showClientProjects={clientPortalEnabled()} />
  </div>;
}
