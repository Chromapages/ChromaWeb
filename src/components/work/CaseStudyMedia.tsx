import Image from "next/image";
import {getCaseStudyMediaRole, type PublicCaseStudyMedia} from "@/lib/caseStudyMedia";

export function ProjectMediaFrame({media, featured = false, compact = false, wide = false}: {
  media: PublicCaseStudyMedia;
  featured?: boolean;
  compact?: boolean;
  wide?: boolean;
}) {
  const label = media.caption || getCaseStudyMediaRole(media.mediaRole)?.label;
  const image = (
    <Image alt={media.alt ?? ""} className="h-auto w-full" width={1600} height={1000}
      loading={featured ? "eager" : "lazy"} sizes={wide ? "(min-width: 1280px) 1200px, 100vw" : "(min-width: 1280px) 720px, (min-width: 1024px) 55vw, 100vw"} src={media.url} />
  );

  return (
    <figure className="min-w-0">
      {compact ? <div className="overflow-hidden rounded-xl ring-1 ring-ink/10 group-hover:ring-2 group-hover:ring-indigo">{image}</div> : (
        <a href={media.url} target="_blank" rel="noopener noreferrer"
          aria-label={`View full size: ${media.alt} (opens in a new tab)`}
          className="group block scroll-mt-24 rounded-xl text-indigo focus-visible:outline-2 focus-visible:outline-offset-4">
          <div className="overflow-hidden rounded-xl shadow-md shadow-ink/10 ring-1 ring-ink/10">{image}</div>
          <span className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
            <span className="text-ink/75">{label}</span>
            <span className="underline-offset-4 group-hover:underline">View full size ↗</span>
          </span>
        </a>
      )}
      {!compact && <figcaption className="mt-3 max-w-prose text-sm leading-6 text-ink/80">{media.storytellingJob}</figcaption>}
    </figure>
  );
}

export function CaseStudyMediaGroup({media, title}: {media: PublicCaseStudyMedia[]; title: string}) {
  if (!media.length) return null;
  return (
    <section aria-label={title} className="mx-auto grid w-full max-w-main gap-10 px-5 py-12 sm:px-10">
      {media.map((asset) => <ProjectMediaFrame key={asset.url} media={asset} />)}
    </section>
  );
}
