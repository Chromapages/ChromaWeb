import type {Metadata} from "next";
import {connection} from "next/server";

export const metadata: Metadata = {title: "Client projects"};

export default async function ClientAdminLayout({children}: {children: React.ReactNode}) {
  await connection();
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto grid w-full max-w-5xl gap-7 px-5 py-10 sm:px-8">
      {children}
    </main>
  );
}
