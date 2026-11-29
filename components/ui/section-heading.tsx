import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

type SectionHeadingProps = {
  eyebrow?: string
  title: string
  description?: string
  align?: 'left' | 'center'
  className?: string
}

export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        'max-w-3xl space-y-4',
        align === 'center' && 'mx-auto text-center',
        className
      )}
    >
      {eyebrow ? (
        <Badge
          variant="secondary"
          className={cn(
            'flex h-auto max-w-full whitespace-normal',
            align === 'center' && 'mx-auto'
          )}
        >
          {eyebrow}
        </Badge>
      ) : null}
      <h2 className="cp-heading-2 wrap-break-word">{title}</h2>
      {description ? (
        <p className="cp-intro text-pretty">{description}</p>
      ) : null}
    </div>
  )
}
