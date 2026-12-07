import type {Metadata} from "next";
import {connection} from "next/server";
import {randomUUID} from "node:crypto";
import {ContactPage} from "@/components/content/SingletonPages";
import {isIntakeReady} from "@/lib/intake-store";
import {buildMetadata} from "@/lib/seo";
import {getContactPage} from "@/sanity/lib/contentPages";
import {projectFitServices} from "@/types/intake";

export async function generateMetadata(): Promise<Metadata> {
  const contactPage = await getContactPage();
  return buildMetadata({title: contactPage.data?.title ?? "Contact", description: contactPage.data?.introduction, path: "/contact", seo: contactPage.data?.seo, robots: contactPage.data ? undefined : {index: false, follow: true}});
}

export default async function ContactRoute({searchParams}: {
  searchParams: Promise<{service?: string | string[]; reason?: string | string[]}>;
}) {
  await connection();
  const [contactPage, {service, reason}] = await Promise.all([getContactPage(), searchParams]);
  const existingClient = reason === "client";
  const serviceHint = existingClient ? undefined : projectFitServices.find((name) => name !== "unsure" && name === service);
  const intakeAvailable = contactPage.data && !contactPage.data.formNotice?.trim() ? await isIntakeReady() : false;
  return <ContactPage data={contactPage.data ?? {}} intakeAvailable={intakeAvailable} attemptKey={randomUUID()} serviceHint={serviceHint} existingClient={existingClient} />;
}
