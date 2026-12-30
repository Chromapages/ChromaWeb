import {redirect} from "next/navigation";
import {getCurrentIntakeSession} from "@/lib/intake-staff";
import {StaffSignInForm} from "../StaffForms";

export const metadata = {title: "Staff sign-in"};

export default async function IntakeSignIn() {
  const access = await getCurrentIntakeSession();
  if (access.kind === "authorized") redirect("/portal-admin");
  if (access.kind === "challenge") {
    return <StaffSignInForm employee initial={{kind: access.kind, destination: access.destination, sent: access.sent, retryAt: access.retryAt}} />;
  }
  const message = access.kind === "unavailable" ? "The staff inbox is temporarily unavailable. Try again shortly."
    : access.kind === "limited" ? "Too many attempts. Wait a few minutes before trying again." : undefined;
  if (access.kind === "denied") {
    return <StaffSignInForm employee initial={{kind: "denied", message: "This account doesn’t have access to the staff inbox. Contact your ChromaPages administrator."}} />;
  }
  return <StaffSignInForm employee initial={{kind: "sign-in", message}} />;
}
