import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'rounded-functional border-control bg-surface-lowest text-ink placeholder:text-muted focus-visible:outline-accent aria-invalid:border-error read-only:bg-surface-container-low disabled:bg-bg file:text-ink min-h-12 w-full min-w-0 scroll-mt-6 border px-4 py-3 text-base file:border-0 file:bg-transparent file:font-medium focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed',
        className
      )}
      {...props}
    />
  )
}

export { Input }
