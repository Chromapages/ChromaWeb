import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'rounded-functional border-control bg-surface-lowest text-ink placeholder:text-muted focus-visible:outline-accent aria-invalid:border-error read-only:bg-surface-container-low disabled:bg-bg min-h-24 w-full min-w-0 scroll-mt-6 border px-4 py-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed',
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
