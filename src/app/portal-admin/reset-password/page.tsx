import {connection} from "next/server";
import {PasswordReset} from "../StaffForms";
import {staffResetUrl} from "../reset-url";

export default async function ResetStaffPasswordPage() {
  await connection();
  return <PasswordReset enabled={Boolean(staffResetUrl())} />;
}
