import {redirect} from "next/navigation";
import {connection} from "next/server";
import {getCurrentIntakeSession} from "@/lib/intake-staff";
import {clientPortalEnabled} from "@/lib/client-portal-path";
import IntakeInbox from "./Inbox";

export default async function IntakeInboxPage() {
  await connection();
  const access = await getCurrentIntakeSession();
  if (access.kind !== "authorized") redirect("/portal-admin/login");
  return <IntakeInbox key={access.accountId} accountId={access.accountId} expiresAt={access.expiresAt} showClientProjects={clientPortalEnabled()} />;
}
