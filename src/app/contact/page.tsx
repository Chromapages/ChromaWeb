import type {Metadata} from "next";
import {connection} from "next/server";
import {randomUUID} from "node:crypto";
import {canPreviewCare} from "./care-preview";
import {ContactPage} from "@/components/content/SingletonPages";
import {clientPortalEnabled} from "@/lib/client-portal-path";
import {isIntakeReady} from "@/lib/intake-store";
import {buildMetadata} from "@/lib/seo";
import {getServiceHint} from "@/lib/service-offers";
import {getContactPage} from "@/sanity/lib/contentPages";

export async function generateMetadata(): Promise<Metadata> {
  const contactPage = await getContactPage();
  return buildMetadata({title: contactPage.data?.title ?? "Contact", description: contactPage.data?.introduction, path: "/contact", seo: contactPage.data?.seo, robots: contactPage.status === "empty" ? {index: false, follow: true} : undefined});
}

export default async function ContactRoute({searchParams}: {
  searchParams: Promise<{service?: string | string[]; reason?: string | string[]; trial?: string | string[]}>;
}) {
  await connection();
  const [contactPage, {service, reason, trial}] = await Promise.all([getContactPage(), searchParams]);
  const existingClient = reason === "client";
  const serviceHint = existingClient ? undefined : getServiceHint(service);
  const intakeAvailable = contactPage.data && !contactPage.data.formNotice?.trim() ? await isIntakeReady() : false;
  const shortCare = trial === "short" && serviceHint === "website-app-care" && canPreviewCare();
  return <ContactPage shortCare={shortCare} data={contactPage.data ?? {}} intakeAvailable={intakeAvailable} attemptKey={randomUUID()} serviceHint={serviceHint} existingClient={existingClient} portalEnabled={clientPortalEnabled()} />;
}
