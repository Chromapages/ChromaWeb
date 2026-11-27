import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import './flip-label.css'

export default function FlipLabel({ children, back = children, className, reserve }: {
  children: ReactNode; back?: ReactNode; className?: string; reserve?: readonly string[]
}) {
  return (
    <span className='n3-flip-box'>
      {reserve?.map(label => <span key={label} aria-hidden className='invisible [grid-area:1/1]'>{label}</span>)}
      <span className={cn('n3-flip-face', className)}>{children}</span>
      <span aria-hidden className={cn('n3-flip-face n3-flip-back', className)}>{back}</span>
    </span>
  )
}
