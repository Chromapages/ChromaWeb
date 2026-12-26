import Link from "next/link";
import {getProofClassificationLabel, isProofClassification} from "@/lib/proofClassification";

type Resource = {slug: string; title: string};
export type BuildResourcesData = {
  example?: (Resource & {classification: string; image?: {url?: string | null; alt?: string | null} | null}) | null;
  guide?: Resource | null;
};

export function BuildResources({data, showExampleLink = true}: {data?: BuildResourcesData | null; showExampleLink?: boolean}) {
  const example = data?.example;
  const guide = data?.guide;
  const showExample = showExampleLink && example?.slug && example.title && isProofClassification(example.classification);
  const showGuide = guide?.slug && guide.title;
  if (!showExample && !showGuide) return null;
  const style = "inline-flex min-h-11 items-center font-semibold text-indigo underline underline-offset-4 hover:text-teal focus-visible:outline-indigo";
  return (
    <section className="mx-auto w-full max-w-main px-6 py-12 lg:px-10">
      <h2 className="font-display text-2xl font-bold">Planning a website redesign?</h2>
      <ul className="mt-4">
        {example && showExample && <li>{getProofClassificationLabel(example.classification)} · <Link className={style} href={`/work/${encodeURIComponent(example.slug)}`}>{example.title}</Link></li>}
        {guide && showGuide && <li>Guide · <Link className={style} href={`/insights/${encodeURIComponent(guide.slug)}`}>{guide.title}</Link></li>}
      </ul>
    </section>
  );
}
