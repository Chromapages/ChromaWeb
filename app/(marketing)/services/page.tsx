import type { Metadata } from 'next'
import StickyServicesStack, {
  type ServiceStackItem,
} from '@/components/ui/sticky-services-stack'
import CtaBlock from '@/components/sections/cta-block'
import { getServices } from '@/lib/sanity/fetch'
import { getServiceBySlug, services } from '@/lib/site'
import styles from './services.module.css'

export const metadata: Metadata = {
  title: 'Website services',
  description:
    'Explore Chromapages website builds, landing pages, ecommerce, web apps, and ongoing improvements. Send an inquiry about what needs to change.',
  alternates: { canonical: '/services' },
}

type ServiceGuidance = {
  headline: string
  fit: string
  deliverables: readonly [string, string, string]
  alternate: { slug: string; question: string }
}

const serviceGuidance: Readonly<Partial<Record<string, ServiceGuidance>>> = {
  'marketing-websites': {
    headline: 'Build or redesign your website.',
    fit: 'You need a first site or your current site no longer explains what you offer.',
    deliverables: ['Page layouts', 'Service pages', 'Inquiry forms'],
    alternate: {
      slug: 'ongoing-support',
      question: 'Just need fixes to your current site?',
    },
  },
  'landing-pages': {
    headline: 'Launch a campaign or promotion.',
    fit: 'You’re sending one audience to a page built around one clear action.',
    deliverables: ['Campaign page', 'Offer copy', 'Signup or inquiry form'],
    alternate: {
      slug: 'marketing-websites',
      question: 'Need to explain several services?',
    },
  },
  ecommerce: {
    headline: 'Sell products online.',
    fit: 'You’re launching a store or want to make it easier for shoppers to go from browsing to checkout.',
    deliverables: ['Storefront', 'Product pages', 'Checkout'],
    alternate: {
      slug: 'landing-pages',
      question: 'Promoting an offer without an online checkout?',
    },
  },
  'web-apps': {
    headline: 'Build a tool for a specific task.',
    fit: 'Your team or customers repeat a task that’s hard to manage with spreadsheets or email.',
    deliverables: ['Portals', 'Dashboards', 'Task workflows'],
    alternate: {
      slug: 'marketing-websites',
      question: 'Need a site that explains your services rather than a tool?',
    },
  },
  'ongoing-support': {
    headline: 'Update or fix your existing site.',
    fit: 'Your site still works, but key pages are outdated or hard to use.',
    deliverables: ['Page updates', 'Layout fixes', 'Inquiry flow improvements'],
    alternate: {
      slug: 'marketing-websites',
      question: 'Need a full redesign instead of targeted updates?',
    },
  },
}

export default async function ServicesPage() {
  const published = new Map(
    (await getServices()).map((service) => [service.slug, service])
  )
  const items = services.map<ServiceStackItem>(({ slug, label, summary }) => {
    const record = published.get(slug)
    published.delete(slug)
    const guidance = serviceGuidance[slug]
    const alternate = guidance?.alternate
    const target = alternate && getServiceBySlug(alternate.slug)
    return {
      slug,
      label,
      summary: record?.summary?.trim() || summary,
      headline: guidance?.headline,
      fit: guidance?.fit,
      deliverables: guidance?.deliverables,
      alternate: alternate &&
        target && {
          slug: target.slug,
          label: target.label,
          question: alternate.question,
        },
    }
  })
  published.forEach((record, slug) => {
    const label = record.label?.trim() || record.title?.trim()
    const summary = record.summary?.trim()
    if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && label && summary) {
      items.push({ slug, label, summary })
    }
  })

  return (
    <div className={styles.page}>
      <StickyServicesStack items={items} />
      <CtaBlock
        title="Not sure which service fits?"
        description="Tell us what is not working on your website and what you want it to do better."
        primaryLabel="Send an inquiry"
        primaryHref="/contact"
      />
    </div>
  )
}
