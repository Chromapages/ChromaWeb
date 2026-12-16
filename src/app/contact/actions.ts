"use server";

import {after} from "next/server";
import {z} from "zod";
import {needs} from "@/lib/contact-needs";
import {canPreviewCare} from "./care-preview";
import {recordInquiryAlert, saveIntake} from "@/lib/intake-store";
import {scheduleTriage, triageConfig} from "@/lib/inquiry-handoff";
import {sendInquiryAlert} from "@/lib/staff-sign-in-mail";
import {getContactPage} from "@/sanity/lib/contentPages";
import {projectFitServices, type IntakeRequestType} from "@/types/intake";

const contactFields = {
  attemptKey: z.uuidv4().regex(/^[a-f0-9-]+$/),
  name: z.string().trim().min(2, "Please enter your full name.").max(120),
  email: z.string().trim().email("Enter an email address where we can reply.").max(254),
  hpField: z.string().max(0, "Spam detected.").optional(),
};

const projectFields = {
  ...contactFields,
  requestType: z.literal("prospect"),
  company: z.string().trim().min(2, "Please enter your organization or company name.").max(120),
  website: z.string().trim().max(500).optional(),
};

const shortCareSchema = z.object({
  ...projectFields,
  serviceInterest: z.literal("website-app-care"),
  careTask: z.string().trim().min(5, "Describe the task you want us to check.").max(1500),
});

const contactSchema = z.discriminatedUnion("requestType", [
  z.object({
    ...projectFields,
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
    trigger: z.string().trim().min(5, "Briefly explain why this is a priority now.").max(1500),
    desiredAction: z.string().trim().min(3, "Describe what this should help people do.").max(1500),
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

// Keep accepting earlier forms so an in-flight retry can match the original record.
const journeySchema = z.object({
  ...contactFields,
  need: z.enum(needs.map(({value}) => value), {error: "Choose what you need help with."}),
  name: z.string().trim().max(120).default(""),
  message: z.string().trim().min(10, "Please write at least 10 characters.").max(6000, "Use 6,000 characters or fewer."),
  company: z.string().trim().max(120).default(""),
  website: z.string().trim().max(500).default(""),
  timeline: z.string().trim().max(100).default(""),
  budget: z.enum(["", "flexible", "budget-set"]).default(""),
}).transform(({need, message, company, website, timeline, budget, ...common}) => {
  if (need === "client" || need === "question") {
    return {...common, requestType: need, message};
  }
  return {...common, requestType: "prospect" as const, serviceInterest: need, company,
    budgetRange: budget, message: [
      message,
      website && "Current website: " + website,
      timeline && "Timing: " + timeline,
    ].filter(Boolean).join("\n\n")};
});

export type ProjectFitState = {
  success: boolean;
  message?: string;
  reference?: string;
  requestType?: IntakeRequestType;
  errors?: Record<string, string[]>;
  recovery?: "uncertain" | "conflict";
};

function notifyStaff(reference: string) {
  const recipient = process.env.STAFF_INQUIRY_ALERT_TO?.trim();
  if (!recipient) return;
  const warn = () => console.error("Inquiry alert unconfirmed. Check the staff inbox.");
  // Mail failures must never turn a saved inquiry into a failed submission.
  try {
    after(async () => {
      try {
        if (!await recordInquiryAlert(reference, "claim")) return;
        const sent = await sendInquiryAlert(recipient);
        const recorded = await recordInquiryAlert(reference, sent ? "accepted" : "failed");
        if (!sent || !recorded) warn();
      } catch {
        warn();
      }
    });
  } catch {
    warn();
  }
}

export async function submitProjectFit(
  _prevState: ProjectFitState,
  formData: FormData
): Promise<ProjectFitState> {
  const schema = formData.has("need") ? journeySchema : formData.has("careTask") && canPreviewCare() ? shortCareSchema : contactSchema;
  const parsed = schema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    const flattened: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0]);
      (flattened[field] ??= []).push(issue.message);
    }
    return {
      success: false,
      message: "Review the highlighted fields and try again.",
      errors: flattened,
    };
  }

  const contact = (await getContactPage()).data;
  if (!contact || contact.formNotice?.trim()) {
    return {success: false, message: "The form is temporarily unavailable. Please use the studio email on this page."};
  }

  const inquiry = parsed.data;
  const projectDetails = inquiry.requestType !== "prospect"
    ? {company: "", projectType: "", budgetRange: "", message: inquiry.message}
    : "budgetRange" in inquiry ? {
    company: inquiry.company,
    projectType: inquiry.serviceInterest,
    budgetRange: inquiry.budgetRange,
    message: inquiry.message,
  } : "careTask" in inquiry ? {
    company: inquiry.company,
    projectType: inquiry.serviceInterest,
    budgetRange: "",
    message: [
      `Task to check: ${inquiry.careTask}`,
      inquiry.website && `Current website: ${inquiry.website}`,
      "Not collected: industry, decision authority, budget and timeline.",
    ].filter(Boolean).join("\n\n"),
  } : {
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
  };
  const submission = {
    requestType: inquiry.requestType,
    name: inquiry.name,
    email: inquiry.email,
    ...projectDetails,
  };
  if (Buffer.byteLength(JSON.stringify(submission), "utf8") > 32 * 1024) {
    return {success: false, message: "This message is too long. Shorten it and try again."};
  }

  try {
    const triage = triageConfig();
    const saved = await saveIntake(inquiry.attemptKey, submission, triage?.environment);
    if (saved.result === "saved") {
      notifyStaff(saved.reference);
      if (triage) {
        try {
          scheduleTriage(triage, saved.id);
        } catch {
          console.error("Follow-up scheduling unavailable. Review the staff inbox.");
        }
      }
      const receipt = {
        prospect: "We received your project inquiry. Keep this reference for your project discussion.",
        client: "We received your support request. Keep private details out of email.",
        question: "We received your question. Keep this reference in case you need to add information.",
      };
      return {success: true, reference: saved.reference, requestType: inquiry.requestType, message: receipt[inquiry.requestType]};
    }
    if (saved.result === "limited") {
      return {success: false, message: "The form is receiving too many messages. Try again in a few minutes or email the studio."};
    }
    if (saved.result === "conflict") {
      return {
        success: false,
        recovery: "conflict",
        message: "A different message was already saved. Send this as a new request only if you need both.",
      };
    }
  } catch {
    // Supabase may have saved the inquiry even if its response did not arrive.
  }

  return {
    success: false,
    recovery: "uncertain",
    message: "We couldn’t confirm receipt. Your answers are still here. Try again to check or finish sending.",
  };
}
