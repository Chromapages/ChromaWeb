export type IndustryDirectoryRecord = {
  id?: string | null;
  title?: string | null;
  slug?: string | null;
  directoryStatus?: "featured" | "listed" | "comingSoon" | null;
  priorityRank?: number | null;
  listEyebrow?: string | null;
  hook?: string | null;
  listDescription?: string | null;
  conversionGoals?: string[] | null;
};

export type IndustryVertical = {
  id: string;
  order: number;
  categoryLabel: string;
  title: string;
  hookQuote: string;
  hookQuoteLink?: string;
  description: string;
  conversionActions: string[];
  exploreLink?: string;
  isPriority: boolean;
  isComingSoon: boolean;
};

function nonEmptyString(value: string | null | undefined) {
  const trimmedValue = value?.trim();
  return trimmedValue || undefined;
}

export function mapIndustryDirectory(records: IndustryDirectoryRecord[]): IndustryVertical[] {
  return records.map((record, index) => {
    const slug = nonEmptyString(record.slug);
    const isComingSoon = record.directoryStatus === "comingSoon" || !slug;

    return {
      id: nonEmptyString(record.id) ?? slug ?? `industry-${index + 1}`,
      order: index + 1,
      categoryLabel: nonEmptyString(record.listEyebrow) ?? (isComingSoon ? "Coming soon" : "Industry vertical"),
      title: nonEmptyString(record.title) ?? "",
      hookQuote: nonEmptyString(record.hook) ?? "",
      description: nonEmptyString(record.listDescription) ?? "",
      conversionActions: record.conversionGoals?.map((goal) => goal.trim()).filter(Boolean) ?? [],
      exploreLink: isComingSoon ? undefined : `/industries/${slug}`,
      isPriority: record.directoryStatus === "featured",
      isComingSoon,
    };
  });
}
