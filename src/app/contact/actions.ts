"use server";

import {z} from "zod";
import {headers} from "next/headers";
import {fetchIntakeWorker, intakeWorkerConfig} from "@/lib/intake-worker";
import {allowProjectFitSubmission} from "@/lib/project-fit-limit";
import {getContactPage} from "@/sanity/lib/contentPages";
import {projectFitServices} from "@/types/intake";

const contactFields = {
  attemptKey: z.uuidv4(),
  name: z.string().trim().min(2, "Please enter your full name.").max(120),
  email: z.string().trim().email("Enter an email address where we can reply.").max(254),
  hpField: z.string().max(0, "Spam detected.").optional(),
};

const contactSchema = z.discriminatedUnion("requestType", [
  z.object({
    ...contactFields,
    requestType: z.literal("prospect"),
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
    serviceInterest: z.enum(projectFitServices),
    investmentRange: z.enum(["18k-35k", "6.5k-12k", "35k-75k", "2.5k-5k", "flexible", "budget-set"]),
    timeline: z.enum(["immediate", "1-3-months", "3-6-months", "exploratory"]),
    isDecisionMaker: z.enum(["yes", "partner", "marketing-lead", "evaluating"]),
    notes: z.string().trim().max(3000).optional(),
  }),
  z.object({
    ...contactFields,
    requestType: z.enum(["client", "question"]),
    message: z.string().trim().min(10, "Tell us a little more so we know how to help.").max(10000),
  }),
]);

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
  const parsed = contactSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    const flattened = parsed.error.flatten().fieldErrors;
    return {
      success: false,
      message: "Review the highlighted fields and try again.",
      errors: flattened,
    };
  }

  let secret: string;
  try {
    ({secret} = intakeWorkerConfig());
  } catch {
    return {success: false, message: "The form is temporarily unavailable. Please use the studio email below."};
  }
  const contact = (await getContactPage()).data;
  if (!contact || contact.formNotice?.trim()) {
    return {success: false, message: "The form is temporarily unavailable. Please use the studio email below."};
  }

  const clientKey = allowProjectFitSubmission(await headers(), secret);
  if (!clientKey) {
    return {success: false, message: "We couldn't accept the submission. Try again later or email the studio."};
  }

  const inquiry = parsed.data;
  const projectDetails = inquiry.requestType === "prospect" ? {
    company: inquiry.company,
    projectType: inquiry.serviceInterest,
    budgetRange: inquiry.investmentRange,
    message: [
      ["Industry", inquiry.industry],
      ["Current website", inquiry.website],
      ["What changed", inquiry.trigger],
      ["Desired visitor action", inquiry.desiredAction],
      ["Timeline", inquiry.timeline],
      ["Decision authority", inquiry.isDecisionMaker],
      ["Additional context", inquiry.notes],
    ].filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`).join("\n\n"),
  } : {message: inquiry.message};
  const body = JSON.stringify({
    requestType: inquiry.requestType,
    name: inquiry.name,
    email: inquiry.email,
    ...projectDetails,
  });
  if (Buffer.byteLength(body, "utf8") > 32 * 1024) {
    return {success: false, message: "This message is too long. Shorten it and try again."};
  }

  try {
    const response = await fetchIntakeWorker("/requests/idempotent", {
      method: "POST",
      headers: {"Content-Type": "application/json", "Idempotency-Key": inquiry.attemptKey, "X-Intake-Client": clientKey},
      body,
    });
    if (response.status === 201) {
      const accepted = receipt.safeParse(await response.json());
      if (accepted.success) {
        return {
          success: true,
          reference: accepted.data.reference,
          message: "We received your message. Keep this reference for follow-up.",
        };
      }
    } else if (response.status === 429) {
      return {success: false, message: "Too many submissions. Please try again later."};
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
