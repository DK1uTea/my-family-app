// Adapted from ReUI Timeline (Radix Nova). See REUI-LICENSE.txt.
import type { ComponentProps } from 'react'
import { Slot } from 'radix-ui'
import { cn } from '@/lib/utils'

type Props = ComponentProps<'div'> & { asChild?: boolean }

export function ReuiTimelineIndicator({ asChild = false, className, ...props }: Props) {
  const Component = asChild ? Slot.Root : 'div'

  return (
    <Component
      {...props}
      aria-hidden="true"
      data-slot="timeline-indicator"
      className={cn('size-3.5 rounded-full border-2 border-primary bg-card', className)}
    />
  )
}
