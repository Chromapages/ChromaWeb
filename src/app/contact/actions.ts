"use server";

import {z} from "zod";
import {headers} from "next/headers";
import {fetchIntakeWorker} from "@/lib/intake-worker";
import {allowProjectFitSubmission} from "@/lib/project-fit-limit";

const ProjectFitSchema = z.object({
  attemptKey: z.uuidv4(),
  name: z.string().trim().min(2, "Please enter your full name.").max(120),
  email: z.string().trim().email("Please provide a valid business email address.").max(254),
  company: z.string().trim().min(2, "Please enter your organization or company name.").max(120),
  website: z.string().trim().max(500).optional(),
  industry: z.enum([
    "accounting-advisory",
    "restaurant-qsr",
    "professional-services",
    "insurance",
    "hospitality",
    "contractor-trades",
    "nonprofit-church",
    "other",
  ]),
  trigger: z.string().trim().min(5, "Please briefly explain what changed that made the digital presence a priority now.").max(1500),
  desiredAction: z.string().trim().min(3, "Please describe the key customer action or transformation needed.").max(1500),
  serviceInterest: z.enum([
    "signature-website",
    "landing-page-sprint",
    "digital-product-build",
    "growth-partnership",
    "digital-elevation-audit",
    "unsure",
  ]),
  investmentRange: z.enum(["18k-35k", "6.5k-12k", "35k-75k", "2.5k-5k", "flexible"]),
  timeline: z.enum(["immediate", "1-3-months", "3-6-months", "exploratory"]),
  isDecisionMaker: z.enum(["yes", "partner", "marketing-lead", "evaluating"]),
  notes: z.string().trim().max(3000).optional(),
  hpField: z.string().max(0, "Spam detected."),
});

export type ProjectFitState = {
  success: boolean;
  message?: string;
  reference?: string;
  errors?: Record<string, string[]>;
};

const receipt = z.object({
  ok: z.literal(true),
  id: z.uuid(),
  reference: z.string().regex(/^REQ-\d+$/),
  createdAt: z.iso.datetime(),
});

export async function submitProjectFit(
  _prevState: ProjectFitState,
  formData: FormData
): Promise<ProjectFitState> {
  const rawData = {
    attemptKey: formData.get("attemptKey"),
    name: formData.get("name"),
    email: formData.get("email"),
    company: formData.get("company"),
    website: formData.get("website") || undefined,
    industry: formData.get("industry"),
    trigger: formData.get("trigger"),
    desiredAction: formData.get("desiredAction"),
    serviceInterest: formData.get("serviceInterest"),
    investmentRange: formData.get("investmentRange"),
    timeline: formData.get("timeline"),
    isDecisionMaker: formData.get("isDecisionMaker"),
    notes: formData.get("notes") || undefined,
    hpField: formData.get("hpField") || "",
  };

  const parsed = ProjectFitSchema.safeParse(rawData);

  if (!parsed.success) {
    const flattened = parsed.error.flatten().fieldErrors;
    return {
      success: false,
      message: "Please review the highlighted fields to complete your qualification submission.",
      errors: flattened,
    };
  }

  if (!allowProjectFitSubmission(await headers())) {
    return {success: false, message: "Too many submissions. Please try again later."};
  }

  const inquiry = parsed.data;
  const message = [
    ["Industry", inquiry.industry],
    ["Current website", inquiry.website],
    ["What changed", inquiry.trigger],
    ["Desired visitor action", inquiry.desiredAction],
    ["Timeline", inquiry.timeline],
    ["Decision authority", inquiry.isDecisionMaker],
    ["Additional context", inquiry.notes],
  ].filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`).join("\n\n");

  try {
    const response = await fetchIntakeWorker("/requests/idempotent", {
      method: "POST",
      headers: {"Content-Type": "application/json", "Idempotency-Key": inquiry.attemptKey},
      body: JSON.stringify({
        requestType: "prospect",
        name: inquiry.name,
        email: inquiry.email,
        company: inquiry.company,
        projectType: inquiry.serviceInterest,
        budgetRange: inquiry.investmentRange,
        message,
      }),
    });
    if (response.status === 201) {
      const accepted = receipt.safeParse(await response.json());
      if (accepted.success) {
        return {
          success: true,
          reference: accepted.data.reference,
          message: "We received your Project Fit review. Keep this reference for follow-up.",
        };
      }
    } else if (response.status === 409) {
      return {
        success: false,
        message: "This attempt is already associated with a different submission. Reload the page if you intend to start a new inquiry.",
      };
    }
  } catch {
    // The Worker may have saved the inquiry even if its response did not arrive.
  }

  return {
    success: false,
    message: "We couldn’t confirm receipt. Please retry the same submission.",
  };
}
