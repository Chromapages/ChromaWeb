import type { Metadata } from 'next'
import { cache } from 'react'
import Hero from '@/components/sections/hero'
import ProjectCard from '@/components/cards/project-card'
import CtaBlock from '@/components/sections/cta-block'
import SectionHeading from '@/components/ui/section-heading'
import WorkProjectDeck, { type WorkDeckProject } from '@/components/ui/work-project-deck'
import { getCaseStudies } from '@/lib/sanity/fetch'
import { projectPreview } from '@/lib/sanity/project-preview'
import { referenceProjects } from '@/lib/work-deck-references'
import type { CaseStudy } from '@/types/sanity'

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
    const image = project.proofClassification === 'clientProject' ? projectPreview(project) : undefined
    if (!image) {
      otherProjects.push(project)
      continue
    }
    deck.push({
      title: project.label || project.title || 'Client project',
      caption: project.client ? `${project.client} · View case study` : 'View case study',
      href: `/work/${project.slug}`,
      image,
    })
  }
  const showReferences = !projects.some((project) => project.proofClassification === 'clientProject')

  return (
    <>
      <Hero
        eyebrow="Work"
        title={projects.length ? "See the work behind the website." : "Looking for examples of our work?"}
        description={projects.length ? "Explore the project context, the work completed, and the decisions behind it." : "Explore our services or tell us about the website you want to improve."}
        primaryAction={{ label: 'Send an inquiry', href: '/contact' }}
        secondaryAction={{ label: 'View services', href: '/services', variant: 'secondary' }}
      />
      <section className="cp-section border-t border-outline bg-bg pt-6 sm:pt-8 lg:pt-10">
        {projects.length > 0 && (
          <div className="cp-container">
            <SectionHeading title={deck.length ? 'Selected client projects' : 'Context, decisions, and work completed.'} />
          </div>
        )}
        {deck.length > 0 && <WorkProjectDeck projects={deck} />}
        {otherProjects.length > 0 && (
          <div className="cp-container">
            {deck.length > 0 && <h2 className="cp-heading-2 mt-12">More projects</h2>}
            <ul role="list" className="mt-8 list-none divide-y divide-outline border-y border-outline sm:mt-12">
              {otherProjects.map((project) => (
                <li key={project.slug}>
                  <ProjectCard project={project} />
                </li>
              ))}
            </ul>
          </div>
        )}
        {showReferences && <WorkProjectDeck projects={referenceProjects} sample />}
      </section>
      <CtaBlock
        title="What needs to change on your website?"
        description="Tell us about your business and what you want your website to do better."
        primaryLabel="Send an inquiry"
        primaryHref="/contact"
      />
    </>
  )
}
