// Adapted from ReUI Timeline (Radix Nova). See REUI-LICENSE.txt.
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function ReuiTimelineDate({ className, ...props }: ComponentProps<'time'>) {
  return (
    <time
      {...props}
      data-slot="timeline-date"
      className={cn('block text-xs font-semibold tracking-wide text-muted-foreground', className)}
    />
  )
}
