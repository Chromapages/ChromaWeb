import {PreviewImage} from "@/components/ui/PreviewImage";
import styles from "./HeroProject.module.css";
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
  const study =
    project?.slug === "union-national-tax" &&
    project.classification === "real-public-client" &&
    project.projectIdentity?.trim()
      ? project
      : null;
  const images = captures.flatMap(({language, file}) => {
    const image = study?.images?.find((media) => media?.url?.endsWith(`/${file}`));
    return image?.alt?.trim() && isPublicCaseStudyMedia(image) ? [{language, url: image.url, alt: image.alt}] : [];
  });

  return {study, images};
}

export function HomeProof({proof, hasWork}: {proof: ReturnType<typeof getHomeProof>; hasWork?: boolean}) {
  const {study, images} = proof;
  const href = study ? `/work/${study.slug}` : hasWork ? "/work" : "/process";
  return (
    <section id="home-standards-project" tabIndex={-1} aria-labelledby="project-heading" className={styles.case}>
      {study ? (
        <>
          <h2 id="project-heading">
            One website. <i>Two languages.</i>
          </h2>
          <p>
            <span className="sr-only">{getProjectLabel(study.classification)}. </span>We built the{" "}
            <strong>{study.projectIdentity}</strong> website so customers can stay in English or Spanish from the
            first service page to the contact form.
          </p>
          {images.length > 0 && (
            <div className={styles.gallery} data-gallery="">
              {images.map(({language, url, alt}) => (
                <figure key={language}>
                  <Link
                    href={href}
                    aria-label={`Read the ${study.projectIdentity} case study, ${language} example`}
                  >
                    <PreviewImage
                      src={url}
                      alt={alt}
                      width={1455}
                      height={900}
                      sizes="(max-width: 680px) 90vw, (min-width: 1467px) 640px, 44vw"
                      className="h-auto w-full"
                    />
                  </Link>
                  <figcaption>
                    {language === "Spanish" ? <b lang="es">Elija su industria</b> : <b>Tax planning</b>}
                    <span>{language}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </>
      ) : (
        <h2 id="project-heading">Selected work</h2>
      )}
      <div className={styles.actions}>
        <Link className={styles.cta} href={href}>
          {study ? "Read the case study" : hasWork ? "View our work" : "How we work"}
          <svg
            aria-hidden="true"
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
          >
            <path d="M2 12h19m-8-8 8 8-8 8" />
          </svg>
        </Link>
        <Link className={styles.link} href="/services">
          Explore services
        </Link>
      </div>
    </section>
  );
}
