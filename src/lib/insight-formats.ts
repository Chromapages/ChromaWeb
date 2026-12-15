export const formats = [
  {value: "article", title: "Article"},
  {value: "guide", title: "How-to guide"},
  {value: "checklist", title: "Checklist"},
  {value: "comparison", title: "Comparison"},
  {value: "workflow", title: "Workflow"},
] as const;

export type InsightFormat = (typeof formats)[number]["value"];

export function insightFormat(value: unknown) {
  return formats.find((item) => item.value === value) ?? formats[0];
}

export type InsightTools = {
  format?: InsightFormat | null;
  takeaway?: string | null;
  toolHeading?: string | null;
  steps?: Array<{_key: string; title: string; detail: string; owner?: string; exception?: string}> | null;
  checks?: string[] | null;
  choices?: Array<{_key: string; title: string; fit: string; tradeoff: string}> | null;
};

export function toolText(data: InsightTools) {
  const {format, takeaway, toolHeading, steps, checks, choices} = data;
  return [
    takeaway,
    format !== "article" && toolHeading,
    ...(format === "checklist" || format === "workflow" ? checks ?? [] : []),
    ...(format === "comparison" ? choices?.flatMap((c) => [c.title, c.fit, c.tradeoff]) ?? [] : []),
    ...(format === "workflow" || format === "guide"
      ? steps?.flatMap((s) => [s.title, s.detail, ...(format === "workflow" ? [s.owner, s.exception] : [])]) ?? []
      : []),
  ].filter(Boolean).join(" ");
}
