import type { Metadata } from "next";
import {redirect} from "next/navigation";
import {getCurrentSession} from "@/lib/portal/auth";
import "./intake.css";

export const metadata: Metadata = {
  title: "Request Portal Admin | Chromapages",
  description: "Internal dashboard to manage and process client request tickets.",
  robots: "noindex, nofollow",
};

export default async function PortalAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getCurrentSession();
  if (!session) redirect("/login?redirect=/portal-admin");
  if (!session.isStaff) redirect("/portal");

  return (
    <div className="staff-intake min-h-screen bg-slate-950 text-slate-100 selection:bg-indigo-500/30 font-sans">
      {children}
    </div>
  );
}
