import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Hero from '@/components/sections/hero'
import CtaBlock from '@/components/sections/cta-block'
import SectionHeading from '@/components/ui/section-heading'
import RichText from '@/components/ui/rich-text'
import { getServiceBySlug, getServices } from '@/lib/sanity/fetch'
import Button from '@/components/ui/button'

import type { Service } from '@/types/sanity'

const inquiryGuidance = {
  'marketing-websites': {
    fit: [
      'Your website no longer reflects the quality of your business.',
      'Your services are difficult to understand online.',
      'Visitors struggle to find the next step.',
    ],
    prep: [
      'Your current website address, if you have one.',
      'What your business does and what isn’t working on the site.',
      'What you want visitors to do next.',
    ],
  },
  'landing-pages': {
    fit: [
      'You’re promoting a specific campaign, offer, or launch rather than redesigning the whole site.',
      'The page can focus on one message and one action you want visitors to take.',
    ],
    prep: [
      'The goal of your campaign, promotion, or launch.',
      'Who you want the page to reach.',
      'The one action you want visitors to take.',
    ],
  },
  ecommerce: {
    fit: [
      'You sell products online or want to open an online store.',
      'You want to improve how shoppers browse products and get through checkout.',
    ],
    prep: [
      'What products you sell or plan to sell.',
      'A link to your current store, if you have one.',
      'What you want to change about how shoppers browse products or check out.',
    ],
  },
  'web-apps': {
    fit: [
      'Your team or customers need a tool to complete a specific task, not just a page that explains your services.',
    ],
    prep: [
      'Who will use the tool.',
      'How they handle the task today.',
      'What you want them to be able to accomplish.',
    ],
  },
  'ongoing-support': {
    fit: [
      'You already have a live website and need updates or fixes rather than a new site or redesign.',
    ],
    prep: [
      'Your current website address. Include the affected page if you know it.',
      'What you want to update or what isn’t working.',
    ],
  },
}

interface ServicePageProps {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  const services = await getServices()
  return services.map((service: Service) => ({
    slug: service.slug,
  }))
}

export async function generateMetadata({
  params,
}: ServicePageProps): Promise<Metadata> {
  const { slug } = await params
  const service = await getServiceBySlug(slug)

  if (!service) return { title: 'Service Not Found' }

  return {
    title: service.title || service.label || 'Service',
    description: service.summary,
    alternates: { canonical: `/services/${slug}` },
  }
}

export default async function ServiceDetailPage({ params }: ServicePageProps) {
  const { slug } = await params
  const service = await getServiceBySlug(slug)

  if (!service) notFound()
  const guidance = Object.hasOwn(inquiryGuidance, slug)
    ? inquiryGuidance[slug as keyof typeof inquiryGuidance]
    : undefined
  const features = service.features?.filter((feature) => feature.trim())

  return (
    <>
      <Hero
        eyebrow="Services"
        title={service.title || service.label || 'Service'}
        description={service.summary}
        primaryAction={{ label: 'Send an inquiry', href: '/contact' }}
        secondaryAction={{
          label: 'Back to services',
          href: '/services',
          variant: 'secondary',
        }}
      />

      <section className="cp-section border-outline bg-bg border-t">
        <div className="cp-container cp-grid items-start gap-y-8 text-pretty">
          <article className="col-span-full min-w-0 lg:col-span-8">
            {guidance ? (
              <>
                <SectionHeading
                  title="When this is a good fit"
                  className="mb-6"
                />
                <ul className="text-muted max-w-prose list-disc space-y-3 ps-5">
                  {guidance.fit.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <SectionHeading
                  eyebrow="The service"
                  title="About this service."
                  className="mb-6"
                />
                {service.description?.length ? (
                  <RichText value={service.description} />
                ) : (
                  <p className="text-muted max-w-[68ch]">
                    {service.body || service.summary}
                  </p>
                )}
              </>
            )}
          </article>

          <aside className="col-span-full min-w-0 space-y-6 lg:col-span-4">
            {features?.length ? (
              <div className="border-outline border-t pt-5">
                <h2 className="text-xl font-semibold">Key Deliverables</h2>
                <ul className="text-muted mt-4 list-disc space-y-2 ps-5">
                  {features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="rounded-panel border-outline bg-surface-lowest border p-6">
              {guidance ? (
                <>
                  <h2 className="text-xl font-semibold">
                    What to bring to your inquiry
                  </h2>
                  <ul className="text-muted mt-3 list-disc space-y-2 ps-5">
                    {guidance.prep.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </>
              ) : (
                <>
                  <h2 className="text-xl font-semibold">
                    Have a question about this service?
                  </h2>
                  <p className="text-muted mt-3">
                    Tell us what needs to change and which service you are
                    considering.
                  </p>
                </>
              )}
              <Button href="/contact" variant="primary" className="mt-5">
                Send an inquiry
              </Button>
            </div>
          </aside>
        </div>
      </section>

      <CtaBlock
        title="Is this the right service for your website?"
        description="Start with the problem you want to solve."
        primaryLabel="Send an inquiry"
        primaryHref="/contact"
      />
    </>
  )
}
