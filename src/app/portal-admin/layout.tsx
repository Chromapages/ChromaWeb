import type {Metadata, Viewport} from "next";
import {StaffPwa} from "./StaffPwa";
import "./intake.css";

export const metadata: Metadata = {
  title: "Contact inbox",
  robots: {index: false, follow: false},
  manifest: "/portal-admin/manifest.webmanifest",
  appleWebApp: {capable: true, title: "Chroma Staff", statusBarStyle: "default"},
};

export const viewport: Viewport = {viewportFit: "cover", themeColor: "#ffffff"};

export default function IntakeLayout({children}: {children: React.ReactNode}) {
  return (
    <div className="staff-intake min-h-screen bg-slate-950 text-slate-100">
      <StaffPwa />
      {children}
    </div>
  );
}
