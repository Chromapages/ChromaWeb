import React from "react";

type JsonLdProps = {
  data: Record<string, unknown>;
};

export function JsonLd({data}: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{__html: JSON.stringify(data).replace(/</g, "\\u003c")}}
    />
  );
}

export function buildOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "ChromaPages",
    url: "https://chromapages.com",
    logo: "https://chromapages.com/brand/chromapages-logo.svg",
    description: "Premium web design and development studio for growth-minded service businesses.",
    slogan: "Your business has evolved. Your website should show it.",
  };
}

export function buildServiceSchema({
  name,
  description,
  url,
}: {
  name: string;
  description: string;
  url: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: name,
    provider: {
      "@type": "Organization",
      name: "ChromaPages",
      url: "https://chromapages.com",
    },
    description,
    url,
  };
}

export function buildArticleSchema({
  title,
  description,
  url,
  datePublished,
  dateModified,
  authorName,
  imageUrl,
}: {
  title: string;
  description?: string;
  url: string;
  datePublished?: string | null;
  dateModified?: string;
  authorName?: string | null;
  imageUrl?: string;
}) {
  if (!title.trim() || !authorName?.trim() || !datePublished || Number.isNaN(Date.parse(datePublished))) return null;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description,
    url,
    datePublished,
    dateModified,
    author: {
      "@type": /^ChromaPages(?: Studio)?$/i.test(authorName.trim()) ? "Organization" : "Person",
      name: authorName,
    },
    publisher: {
      "@type": "Organization",
      name: "ChromaPages",
      logo: {
        "@type": "ImageObject",
        url: "https://chromapages.com/brand/chromapages-logo.svg",
      },
    },
    ...(imageUrl ? {image: imageUrl} : {}),
  };
}

export function buildBreadcrumbSchema(items: Array<{name: string; url: string}>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
