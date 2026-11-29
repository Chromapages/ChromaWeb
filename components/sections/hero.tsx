import Button from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

type HeroProps = {
  eyebrow?: string
  title?: string
  description?: string
  primaryAction?: { label: string; href: string }
  secondaryAction?: {
    label: string
    href: string
    variant?: 'primary' | 'secondary' | 'tertiary'
  }
}

const inquiryAction = { label: 'Send an inquiry', href: '/contact' }

export default function Hero({
  eyebrow = 'Websites for service businesses',
  title,
  description = 'Your business has moved forward. Your website should show it. Chromapages designs and builds websites that explain what you offer and make the next step clear.',
  primaryAction = inquiryAction,
  secondaryAction = { label: 'View work', href: '/work' },
}: HeroProps) {
  return (
    <section className="bg-bg cp-section" aria-labelledby="hero-title">
      <div className="cp-container">
        <div className="max-w-3xl">
          {eyebrow && (
            <Badge
              variant="secondary"
              className="mb-3 flex h-auto max-w-full whitespace-normal"
            >
              {eyebrow}
            </Badge>
          )}
          <h1
            id="hero-title"
            className="cp-heading-1 font-extrabold wrap-break-word"
          >
            {title ?? (
              <>A website that reflects the quality of your business.</>
            )}
          </h1>
          <p className="cp-intro mt-6">{description}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              href={primaryAction.href}
              analyticsLabel="Hero primary CTA"
              analyticsLocation="hero"
            >
              {primaryAction.label}
            </Button>
            <Button
              href={secondaryAction.href}
              variant={secondaryAction.variant ?? 'secondary'}
              analyticsLabel="Hero secondary CTA"
              analyticsLocation="hero"
            >
              {secondaryAction.label}
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
