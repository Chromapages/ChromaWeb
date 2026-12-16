import type {Metadata} from "next";
import {connection} from "next/server";
import {randomUUID} from "node:crypto";
import {ContactPage} from "@/components/content/SingletonPages";
import {clientPortalEnabled} from "@/lib/client-portal-path";
import {isIntakeReady} from "@/lib/intake-store";
import {buildMetadata} from "@/lib/seo";
import {getServiceHint} from "@/lib/service-offers";
import {getContactPage} from "@/sanity/lib/contentPages";

export async function generateMetadata(): Promise<Metadata> {
  const contactPage = await getContactPage();
  return buildMetadata({title: "Contact", description: contactPage.data?.introduction, path: "/contact", seo: {...contactPage.data?.seo, metaTitle: "Contact"}, robots: contactPage.status === "empty" ? {index: false, follow: true} : undefined});
}

export default async function ContactRoute({searchParams}: {
  searchParams: Promise<{service?: string | string[]; reason?: string | string[]}>;
}) {
  await connection();
  const [contactPage, {service, reason}] = await Promise.all([getContactPage(), searchParams]);
  const existingClient = reason === "client";
  const serviceHint = existingClient ? undefined : getServiceHint(service) ??
    (service === "unsure" || reason === "project" ? "unsure" : undefined);
  const intakeAvailable = contactPage.data && !contactPage.data.formNotice?.trim() ? await isIntakeReady() : false;
  return <ContactPage data={contactPage.data ?? {}} intakeAvailable={intakeAvailable} attemptKey={randomUUID()} serviceHint={serviceHint} existingClient={existingClient} portalEnabled={clientPortalEnabled()} />;
}
