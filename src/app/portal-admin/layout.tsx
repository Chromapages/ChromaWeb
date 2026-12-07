import type {Metadata} from "next";
import "./intake.css";

export const metadata: Metadata = {title: "Contact inbox", robots: {index: false, follow: false}};

export default function IntakeLayout({children}: {children: React.ReactNode}) {
  return <div className="staff-intake min-h-screen bg-slate-950 text-slate-100">{children}</div>;
}
