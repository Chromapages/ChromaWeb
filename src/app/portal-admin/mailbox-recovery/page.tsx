import {StaffShell, StaffTitle} from "../StaffForms";

export default function StaffMailboxRecovery() {
  return (
    <StaffShell>
      <StaffTitle>Recover access to your email</StaffTitle>
      <p>Use your email provider’s account recovery to get back into your staff mailbox. If the mailbox address must change, use your existing ChromaPages account-owner access to update it and revoke old sessions.</p>
      <p>Staff sign-in cannot change the destination for your code. Never share your password or codes.</p>
      <a className="text-indigo-300 underline underline-offset-4 hover:text-white" href="/portal-admin/login">Back to staff sign-in</a>
    </StaffShell>
  );
}
