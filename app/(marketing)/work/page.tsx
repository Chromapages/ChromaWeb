import type { Metadata } from 'next'
import { cache } from 'react'
import ProjectCard from '@/components/cards/project-card'
import CtaBlock from '@/components/sections/cta-block'
import SectionHeading from '@/components/ui/section-heading'
import WorkProjectDeck, {
  type WorkDeckProject,
} from '@/components/ui/work-project-deck'
import { getCaseStudies } from '@/lib/sanity/fetch'
import { projectPreview } from '@/lib/sanity/project-preview'
import { referenceProjects } from '@/lib/work-deck-references'
import type { CaseStudy } from '@/types/sanity'
import styles from './work.module.css'

const getWorkProjects = cache(getCaseStudies)

export async function generateMetadata(): Promise<Metadata> {
  const hasProjects = (await getWorkProjects()).length > 0
  return {
    title: hasProjects ? 'Website projects' : 'Work',
    description: hasProjects
      ? 'Explore project context, the work completed, and the decisions behind Chromapages projects.'
      : 'Browse credited website examples or send an inquiry about your own project.',
    alternates: { canonical: '/work' },
  }
}

export default async function WorkPage() {
  const projects = await getWorkProjects()
  const deck: WorkDeckProject[] = []
  const otherProjects: CaseStudy[] = []
  for (const project of projects) {
    const image =
      project.proofClassification === 'clientProject'
        ? projectPreview(project)
        : undefined
    if (!image) {
      otherProjects.push(project)
      continue
    }
    deck.push({
      title: project.label || project.title || 'Client project',
      caption: project.client
        ? `${project.client} · View case study`
        : 'View case study',
      href: `/work/${project.slug}`,
      image,
    })
  }
  const showReferences = !projects.some(
    (project) => project.proofClassification === 'clientProject'
  )

  return (
    <div className={styles.page}>
      <h1 className="sr-only">Work</h1>
      <section className="cp-section border-outline bg-bg border-t pt-2">
        {projects.length > 0 && (
          <div className="cp-container">
            <SectionHeading
              title={
                deck.length
                  ? 'Selected client projects'
                  : 'Context, decisions, and work completed.'
              }
            />
          </div>
        )}
        {deck.length > 0 && <WorkProjectDeck projects={deck} />}
        {otherProjects.length > 0 && (
          <div className="cp-container">
            {deck.length > 0 && (
              <h2 className="cp-heading-2 mt-12">More projects</h2>
            )}
            <ul
              role="list"
              className="divide-outline border-outline mt-8 list-none divide-y border-y sm:mt-12"
            >
              {otherProjects.map((project) => (
                <li key={project.slug}>
                  <ProjectCard project={project} />
                </li>
              ))}
            </ul>
          </div>
        )}
        {showReferences && (
          <WorkProjectDeck projects={referenceProjects} sample />
        )}
      </section>
      <CtaBlock
        title="What needs to change on your website?"
        description="Tell us about your business and what you want your website to do better."
        primaryLabel="Send an inquiry"
        primaryHref="/contact"
      />
    </div>
  )
}
