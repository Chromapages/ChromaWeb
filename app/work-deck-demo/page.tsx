import type { Metadata } from 'next'
import Link from 'next/link'
import Header from '@/components/global/header'
import Footer from '@/components/global/footer'
import WorkProjectDeck, { type WorkDeckProject } from '@/components/ui/work-project-deck'

export const metadata: Metadata = {
  title: 'Work deck preview',
  description: 'An isolated preview of the scroll-stacking Work layout.',
  robots: { index: false, follow: false },
}

const referenceProjects: readonly WorkDeckProject[] = [
  { title: 'Aakash Mehra', caption: 'aakashmehra.com', href: 'https://aakashmehra.com', image: { src: '/images/work-deck-preview/studio.webp', alt: 'Aakash Mehra’s studio homepage' } },
  { title: 'Troose Tours', caption: 'troosetours.com', href: 'https://troosetours.com', image: { src: '/images/work-deck-preview/tours.webp', alt: 'Troose Tours homepage' } },
  { title: 'Taj', caption: 'tajdining.jp', href: 'https://tajdining.jp', image: { src: '/images/work-deck-preview/restaurant.webp', alt: 'Taj restaurant homepage' } },
]

export default function WorkDeckDemo() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="cp-section">
        <header className="cp-container">
          <h1 className="cp-heading-1">Work deck preview.</h1>
          <p className="cp-intro mt-4">Scroll through three examples from Aakash Mehra’s Project Deck. These are reference sites, not Chromapages client work.</p>
        </header>
        <WorkProjectDeck projects={referenceProjects} sample />
        <div className="cp-container mt-8">
          <Link href="/work" className="cp-text-link">Back to Chromapages Work</Link>
        </div>
      </main>
      <Footer />
    </>
  )
}
