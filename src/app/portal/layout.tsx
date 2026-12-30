import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {connection} from "next/server";
import {clientPortalEnabled} from "@/lib/client-portal-path";

export const metadata: Metadata = {title: "Client workspace", robots: {index: false, follow: false}};

export default async function PortalLayout({children}: {children: React.ReactNode}) {
  await connection();
  if (!clientPortalEnabled()) notFound();
  return (
    <main id="main-content" tabIndex={-1}
      className="mx-auto grid w-full max-w-5xl gap-7 px-5 py-10 has-[>[data-portal-login]]:max-w-none has-[>[data-portal-login]]:p-0 sm:px-8 sm:py-14">
      {children}
    </main>
  );
}
