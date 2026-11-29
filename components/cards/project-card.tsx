import Image from 'next/image'
import Button from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import type { CaseStudy } from '@/types/sanity'
import { projectPreview } from '@/lib/sanity/project-preview'
import { cn } from '@/lib/utils'

type ProjectCardProps = {
  project: CaseStudy
  className?: string
}

export default function ProjectCard({ project, className }: ProjectCardProps) {
  const { proofClassification } = project
  const classification =
    proofClassification === 'internalConcept'
      ? 'Internal concept'
      : proofClassification === 'clientProject'
        ? 'Client project'
        : null
  const image = projectPreview(project)
  const title = project.label || project.title || 'Project'
  const summary = project.summary || project.excerpt

  return (
    <article
      className={cn('cp-grid items-start gap-y-5 py-6 sm:py-8', className)}
    >
      {image ? (
        <Image
          src={image.src}
          alt={image.alt}
          width={1600}
          height={900}
          sizes="(min-width: 1376px) 845px, (min-width: 1024px) calc(66.67vw - 72px), (min-width: 640px) calc(100vw - 64px), calc(100vw - 40px)"
          className="rounded-structural col-span-full h-auto w-full lg:col-span-8"
        />
      ) : null}

      <div className={cn('col-span-full min-w-0', image && 'lg:col-span-4')}>
        {classification ? (
          <Badge
            variant="secondary"
            className="mb-3 flex h-auto max-w-full whitespace-normal"
          >
            {classification}
          </Badge>
        ) : null}
        <h3 className="text-xl font-semibold wrap-break-word lg:text-2xl">
          {title}
        </h3>
        {summary ? (
          <p className="text-muted mt-3 max-w-[68ch]">{summary}</p>
        ) : null}
        <Button
          href={`/work/${project.slug}`}
          variant="tertiary"
          analyticsLabel={`View ${project.label || project.title}`}
          analyticsLocation="project-card"
          className="mt-2"
          aria-label={`View project: ${title}`}
        >
          View project
        </Button>
      </div>
    </article>
  )
}
