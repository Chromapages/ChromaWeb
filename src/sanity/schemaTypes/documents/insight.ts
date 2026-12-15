import {defineArrayMember, defineField, defineType} from "sanity";

import {formats} from "../../../lib/insight-formats";
import {publishingStatusOptions, validateInsightReadiness, validateSeoReadiness} from "../objects/publishing";

export const insight = defineType({
  name: "insight",
  title: "Insight",
  type: "document",
  fields: [
    defineField({name: "title", title: "Title", type: "string", validation: (rule) => rule.required()}),
    defineField({
      name: "publishingStatus",
      title: "Publishing readiness",
      type: "string",
      description: "Only Published ready insights can appear on the public site. Complete editorial review before selecting it.",
      options: {list: publishingStatusOptions, layout: "radio"},
      initialValue: "draft",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: {source: "title", maxLength: 96},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "format", title: "Reader format", type: "string", initialValue: "article",
      options: {list: [...formats], layout: "radio"},
      description: "Choose the reading experience. Existing articles can keep their original body.",
    }),
    defineField({name: "takeaway", title: "Key takeaway", type: "text", rows: 2}),
    defineField({
      name: "toolHeading", title: "Activity heading", type: "string",
      description: "The activity appears before the first Heading 2. Put preparation and safety notes in the opening paragraphs.",
      hidden: ({document}) => !document?.format || document.format === "article",
    }),
    defineField({
      name: "steps", title: "Steps in order", type: "array",
      hidden: ({document}) => document?.format !== "workflow" && document?.format !== "guide",
      of: [defineArrayMember({
        type: "object", name: "insightStep", title: "Step",
        fields: [
          defineField({name: "title", type: "string", title: "Short action", validation: (r) => r.required()}),
          defineField({name: "detail", type: "text", rows: 3, title: "Instructions", validation: (r) => r.required()}),
          defineField({name: "owner", type: "string", title: "Responsible person", hidden: ({document}) => document?.format !== "workflow"}),
          defineField({name: "exception", type: "text", rows: 2, title: "If something goes wrong", hidden: ({document}) => document?.format !== "workflow"}),
        ],
      })],
    }),
    defineField({
      name: "checks", title: "Verification checklist", type: "array",
      hidden: ({document}) => document?.format !== "checklist" && document?.format !== "workflow",
      of: [defineArrayMember({type: "string"})],
      validation: (r) => r.unique(),
    }),
    defineField({
      name: "choices", title: "Options to compare", type: "array",
      hidden: ({document}) => document?.format !== "comparison",
      of: [defineArrayMember({
        type: "object", name: "insightChoice", title: "Option",
        fields: [
          defineField({name: "title", type: "string", validation: (r) => r.required()}),
          defineField({name: "fit", type: "text", title: "When it fits", rows: 2, validation: (r) => r.required()}),
          defineField({name: "tradeoff", type: "text", title: "What to check", rows: 2, validation: (r) => r.required()}),
        ],
      })],
    }),
    defineField({name: "category", title: "Category", type: "string"}),
    defineField({name: "author", title: "Author", type: "string"}),
    defineField({
      name: "summary",
      title: "Guide summary",
      type: "text",
      rows: 3,
      description: "Explain the practical value of this guide without claiming client results that the article does not evidence.",
    }),
    defineField({
      name: "publishedAt",
      title: "Publication date",
      type: "datetime",
      description: "Set only when the guide is ready for public publication. Do not use a draft-creation date as a public publication date.",
    }),
    defineField({name: "content", title: "Content", type: "blockContent"}),
    defineField({name: "seo", title: "SEO metadata", type: "seo", validation: (rule) => rule.custom(validateSeoReadiness).warning()}),
    defineField({name: "featuredImage", title: "Featured image", type: "editorialImage"}),
    defineField({
      name: "relatedOffers",
      title: "Related offers",
      type: "array",
      of: [defineArrayMember({type: "reference", to: [{type: "offer"}]})],
    }),
  ],
  validation: (rule) => rule.custom((doc) => {
    const ready = validateInsightReadiness(doc);
    if (ready !== true || doc?.publishingStatus !== "publishedReady") return ready;
    if (doc.format === "checklist" && (!Array.isArray(doc.checks) || !doc.checks.some((s) => typeof s === "string" && s.trim()))) return "Add checklist items.";
    if (doc.format === "comparison" && (!Array.isArray(doc.choices) || doc.choices.length < 2)) return "Add at least two options.";
    if (doc.format === "guide" || doc.format === "workflow") {
      if (!Array.isArray(doc.steps) || doc.steps.length < 2) return "Add at least two steps.";
      if (doc.format === "workflow" && (doc.steps.some((step) => !step?.owner?.trim()) || !doc.steps.some((step) => step?.exception?.trim()) || !Array.isArray(doc.checks) || !doc.checks.length))
        return "Include a responsible person for each step, a fallback and a verification checklist.";
    }
    return true;
  }),
  preview: {select: {title: "title", subtitle: "category", media: "featuredImage"}},
});
