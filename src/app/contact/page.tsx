import type {Metadata} from "next";
import {connection} from "next/server";
import {randomUUID} from "node:crypto";
import {ContactPage} from "@/components/content/SingletonPages";
import {hasIntakeWorker} from "@/lib/intake-worker";
import {buildMetadata} from "@/lib/seo";
import {getContactPage} from "@/sanity/lib/contentPages";

export async function generateMetadata(): Promise<Metadata> {
  const contactPage = await getContactPage();
  return buildMetadata({title: contactPage.data?.title ?? "Contact", description: contactPage.data?.introduction, path: "/contact", seo: contactPage.data?.seo, robots: contactPage.data ? undefined : {index: false, follow: true}});
}

export default async function ContactRoute() {
  await connection();
  const contactPage = await getContactPage();
  return <ContactPage data={contactPage.data ?? {}} intakeAvailable={hasIntakeWorker()} attemptKey={randomUUID()} />;
}
