// Adapted from ReUI Timeline (Radix Nova). See REUI-LICENSE.txt.
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function ReuiTimelineSeparator({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      {...props}
      aria-hidden="true"
      data-slot="timeline-separator"
      className={cn('absolute bg-border', className)}
    />
  )
}
