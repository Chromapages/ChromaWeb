'use client'

import Image from 'next/image'
import {
  Check,
  GripHorizontal,
  GripVertical,
  MoveHorizontal,
  Sparkles,
} from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface Highlight {
  id: string
  icon?: ReactNode
  title: string
  description?: string
}

interface Reveal2Props {
  id?: string
  badge?: { label: string; variant?: 'default' | 'secondary' | 'outline' }
  heading?: string
  description?: string
  highlights?: Highlight[]
  beforeImage?: { src: string; alt: string }
  afterImage?: { src: string; alt: string }
  beforeLabel?: string
  afterLabel?: string
  showLabels?: boolean
  orientation?: 'horizontal' | 'vertical'
  initialPosition?: number
  dividerWidth?: number
  projectTitle?: string
  caption?: string
  className?: string
}

export const reveal2Demo = {
  badge: { label: 'Compare', variant: 'secondary' },
  heading: 'See the difference',
  description:
    'Move the divider to explore two versions of the same scene. A simple way to look more closely at the details.',
  highlights: [
    {
      id: 'same-scene',
      icon: <Check className="size-5" />,
      title: 'The same point of view',
      description: 'Compare grayscale and color without changing the frame.',
    },
    {
      id: 'details',
      icon: <Sparkles className="size-5" />,
      title: 'Explore the details',
      description:
        'Reveal more of either version to see how the presentation changes.',
    },
    {
      id: 'control',
      icon: <MoveHorizontal className="size-5" />,
      title: 'You control the view',
      description: 'Drag the divider, tap a position, or use the keyboard.',
    },
  ],
  beforeImage: {
    src: '/images/comparison/before.webp',
    alt: 'A tree-lined street and restaurant fronts shown in grayscale',
  },
  afterImage: {
    src: '/images/comparison/after.webp',
    alt: 'The same tree-lined street and restaurant fronts shown in color',
  },
  beforeLabel: 'Grayscale',
  afterLabel: 'Color',
  showLabels: true,
  orientation: 'horizontal',
  initialPosition: 50,
  dividerWidth: 4,
  caption:
    'Illustrative photo comparison — not a client redesign or a measured performance result.',
} satisfies Reveal2Props

export function Reveal2({
  id,
  badge = reveal2Demo.badge,
  heading = reveal2Demo.heading,
  description = reveal2Demo.description,
  highlights = reveal2Demo.highlights,
  beforeImage = reveal2Demo.beforeImage,
  afterImage = reveal2Demo.afterImage,
  beforeLabel = 'Before',
  afterLabel = 'After',
  showLabels = true,
  orientation = 'horizontal',
  initialPosition = 50,
  dividerWidth = 4,
  projectTitle,
  caption = reveal2Demo.caption,
  className,
}: Reveal2Props) {
  const [position, setPosition] = useState(() =>
    Number.isFinite(initialPosition)
      ? Math.max(0, Math.min(100, initialPosition))
      : 50
  )
  const uid = useId()
  const headingId = `${uid}-title`
  const instructionsId = `${uid}-instructions`
  const isHorizontal = orientation === 'horizontal'
  const lineWidth = Number.isFinite(dividerWidth)
    ? Math.max(1, Math.min(12, dividerWidth))
    : 4

  return (
    <section
      id={id}
      aria-labelledby={heading ? headingId : undefined}
      aria-label={heading ? undefined : 'Image comparison'}
      className={cn(
        'cp-section border-outline bg-bg scroll-mt-24 border-t',
        className
      )}
    >
      <div className="cp-container grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">
          {badge && (
            <div>
              <Badge variant={badge.variant ?? 'default'}>{badge.label}</Badge>
            </div>
          )}
          {heading && (
            <h2 id={headingId} className="cp-heading-2">
              {heading}
            </h2>
          )}
          {description && (
            <p className="text-muted max-w-xl text-base leading-relaxed sm:text-lg">
              {description}
            </p>
          )}
          {highlights.length > 0 && (
            <ul role="list" className="mt-1 grid list-none gap-3 p-0">
              {highlights.slice(0, 6).map((highlight) => (
                <li
                  key={highlight.id}
                  className="rounded-panel bg-surface-lowest p-4"
                >
                  <div className="flex items-start gap-3">
                    <span aria-hidden="true" className="text-primary shrink-0">
                      {highlight.icon || <Check className="size-5" />}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-ink text-sm font-semibold">
                        {highlight.title}
                      </h3>
                      {highlight.description && (
                        <p className="text-muted mt-1 text-sm leading-relaxed">
                          {highlight.description}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <figure className="min-w-0 lg:col-span-7">
          <div className="rounded-structural border-outline bg-surface-container focus-within:outline-focus relative isolate aspect-[16/10] overflow-hidden border select-none focus-within:outline-2 focus-within:outline-offset-4">
            <div className="absolute inset-0">
              <Image
                src={afterImage.src}
                alt={afterImage.alt}
                fill
                sizes="(min-width: 1440px) 720px, (min-width: 1024px) 58vw, 100vw"
                className="pointer-events-none object-cover"
                draggable={false}
              />
            </div>
            <div
              data-comparison-before="true"
              className="absolute inset-0"
              style={{
                clipPath: isHorizontal
                  ? `inset(0 ${100 - position}% 0 0)`
                  : `inset(0 0 ${100 - position}% 0)`,
              }}
            >
              <Image
                src={beforeImage.src}
                alt={beforeImage.alt}
                fill
                sizes="(min-width: 1440px) 720px, (min-width: 1024px) 58vw, 100vw"
                className="pointer-events-none object-cover"
                draggable={false}
              />
            </div>

            {/* The native range owns pointer capture, touch, and keyboard behavior. */}
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={position}
              onChange={(event) =>
                setPosition(Number(event.currentTarget.value))
              }
              aria-label="Before and after comparison"
              aria-orientation={orientation}
              aria-valuetext={`${position}% of ${beforeLabel} shown`}
              aria-describedby={instructionsId}
              className={cn(
                'reveal2-control absolute inset-0 z-30 m-0 h-full w-full opacity-0',
                isHorizontal ? 'cursor-ew-resize' : 'cursor-ns-resize'
              )}
              style={{
                writingMode: isHorizontal ? 'horizontal-tb' : 'vertical-lr',
                direction: 'ltr',
                touchAction: isHorizontal ? 'pan-y' : 'pan-x',
              }}
            />
            <div
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute z-10 bg-white shadow-lg',
                isHorizontal
                  ? 'inset-y-0 -translate-x-1/2'
                  : 'inset-x-0 -translate-y-1/2'
              )}
              style={{
                [isHorizontal ? 'left' : 'top']: `${position}%`,
                [isHorizontal ? 'width' : 'height']: lineWidth,
              }}
            >
              <div className="border-primary text-primary absolute top-1/2 left-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] bg-white shadow-xl">
                {isHorizontal ? (
                  <GripVertical className="size-5" />
                ) : (
                  <GripHorizontal className="size-5" />
                )}
              </div>
            </div>
            {showLabels && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20"
              >
                <Badge className="bg-ink/85 absolute top-3 left-3 h-auto px-3 py-1.5 text-xs font-semibold text-white sm:top-4 sm:left-4 sm:text-sm">
                  {beforeLabel}
                </Badge>
                <Badge
                  className={cn(
                    'bg-ink/85 absolute h-auto px-3 py-1.5 text-xs font-semibold text-white sm:text-sm',
                    isHorizontal
                      ? 'top-3 right-3 sm:top-4 sm:right-4'
                      : 'bottom-3 left-3 sm:bottom-4 sm:left-4'
                  )}
                >
                  {afterLabel}
                </Badge>
              </div>
            )}
          </div>
          <figcaption className="text-muted mt-4 space-y-2 text-sm leading-relaxed">
            {projectTitle && (
              <h3 className="text-ink text-base font-semibold">
                {projectTitle}
              </h3>
            )}
            {caption && <p>{caption}</p>}
            <p id={instructionsId} className="sr-only">
              Drag or tap to compare. Keyboard: arrow keys adjust the divider;
              Home and End reveal either image.
            </p>
          </figcaption>
          <noscript>
            <style>{'.reveal2-control { display: none; }'}</style>
            <p className="text-muted mt-2 text-sm">
              Both versions are shown together. Enable JavaScript to move the
              divider.
            </p>
          </noscript>
        </figure>
      </div>
    </section>
  )
}

export default Reveal2
