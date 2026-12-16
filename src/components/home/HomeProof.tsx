import {PreviewImage} from "@/components/ui/PreviewImage";
import Link from "next/link";

import type {CaseStudyData} from "@/components/work/CaseStudyPage";
import {getProjectLabel} from "@/components/work/classification";
import {isPublicCaseStudyMedia} from "@/lib/caseStudyMedia";

// Select the two reviewed captures by asset, never by position in the gallery.
const captures = [
  {language: "English", file: "400920f152dd9e8a7048dd1df1c2f7b4218a2342-1455x900.webp"},
  {language: "Spanish", file: "cfc9a2495adb64cc5a6195bf49c00a7c8506d8b3-1455x900.webp"},
];

export function getHomeProof(project?: CaseStudyData | null) {
  const study = project?.slug === "union-national-tax" && project.classification === "real-public-client"
    && project.projectIdentity?.trim() ? project : null;
  const images = captures.flatMap(({language, file}) => {
    const image = study?.images?.find((media) => media?.url?.endsWith(`/${file}`));
    return image?.alt?.trim() && isPublicCaseStudyMedia(image) ? [{language, url: image.url, alt: image.alt}] : [];
  });

  return {study, images};
}

export function HomeProof({proof, hasWork}: {proof: ReturnType<typeof getHomeProof>; hasWork?: boolean}) {
  const {study, images} = proof;
  return (
    <section id="home-standards-project" className="bg-ink text-canvas">
      <div className="mx-auto max-w-main px-5 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold tracking-[0.16em] uppercase">
          <h2 className="text-teal-300">Selected work</h2>
          {study && <span className="border-l border-white/35 pl-4">{getProjectLabel(study.classification)}</span>}
        </div>
        {study ? (
          <>
            <h3 className="mt-4 font-display text-3xl leading-tight tracking-tight text-balance sm:text-4xl lg:text-5xl">{study.projectIdentity}</h3>
            <p className="mt-4 text-pretty text-canvas/85 sm:text-lg">Customers can find the right tax service in English or Spanish.</p>
            {images.length > 0 && (
              <div className="mt-8 grid gap-5 md:grid-cols-2 lg:gap-8">
                {images.map(({language, url, alt}) => (
                  <a key={language} className="group block rounded-lg focus-visible:outline-white!" href={url} target="_blank" rel="noopener noreferrer">
                    <PreviewImage src={url} alt={alt} width={1455} height={900} sizes="(min-width: 1280px) 584px, (min-width: 768px) 46vw, 94vw"
                      className="h-auto w-full rounded-lg bg-white/10 ring-1 ring-white/20 group-hover:ring-teal-300" />
                    <span className="flex min-h-11 items-center justify-between gap-3 text-sm font-medium text-canvas/90">
                      {language}
                      <span className="text-teal-300 group-hover:underline">Full size (new tab) <span aria-hidden="true">↗</span></span>
                    </span>
                  </a>
                ))}
              </div>
            )}
            <Link className="mt-5 inline-flex min-h-12 items-center gap-3 rounded-lg border border-canvas/60 px-5 text-sm font-semibold hover:bg-white/10 focus-visible:outline-white!" href={`/work/${study.slug}`}>
              View the case study <span aria-hidden="true">→</span>
            </Link>
          </>
        ) : (
          <Link href={hasWork ? "/work" : "/process"} className="mt-4 inline-flex min-h-11 items-center underline hover:text-teal-300 focus-visible:outline-white!">
            {hasWork ? "View our work" : "See how we work"}
          </Link>
        )}
      </div>
    </section>
  );
}
