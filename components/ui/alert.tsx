import type { ComponentProps } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const alertVariants = cva('w-full rounded-functional border p-4', {
  variants: {
    variant: {
      default: 'border-outline bg-surface-lowest text-ink',
      destructive: 'border-error bg-surface-container-low text-error',
    },
  },
  defaultVariants: { variant: 'default' },
})

function Alert({
  className,
  variant,
  ...props
}: ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

function AlertTitle({ className, ...props }: ComponentProps<'h2'>) {
  return (
    <h2
      data-slot="alert-title"
      className={cn('font-semibold', className)}
      {...props}
    />
  )
}

function AlertDescription({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      data-slot="alert-description"
      className={cn('mt-1 text-sm', className)}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription }
