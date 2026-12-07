import {redirect} from "next/navigation";
import {connection} from "next/server";
import {getCurrentIntakeSession} from "@/lib/intake-staff";
import IntakeInbox from "./Inbox";

export default async function IntakeInboxPage() {
  await connection();
  if (!(await getCurrentIntakeSession())?.isStaff) redirect("/portal-admin/login");
  return <IntakeInbox />;
}
