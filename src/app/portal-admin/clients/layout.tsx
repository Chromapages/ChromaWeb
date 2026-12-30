import type {Metadata} from "next";
import {clientPortalStaff} from "@/lib/client-portal";
import {StaffNavigation, StaffWorkspaceHeader} from "../StaffNavigation";

export const metadata: Metadata = {title: "Client projects"};

export default async function ClientAdminLayout({children}: {children: React.ReactNode}) {
  await clientPortalStaff();
  return (
    <div className="staff-workspace staff-projects">
      <StaffWorkspaceHeader className="staff-mobile-only" />
      <main id="main-content" tabIndex={-1} className="mx-auto grid w-full max-w-5xl content-start gap-7 px-5 py-10 sm:px-8">
        {children}
      </main>
      <StaffNavigation section="projects" showClientProjects />
    </div>
  );
}
