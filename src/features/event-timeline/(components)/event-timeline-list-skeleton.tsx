import { cn } from '@/lib/utils'
import { Skeleton } from '@/shared/components/ui/skeleton'
import type { TimelineView } from '../(helpers)/timeline-views'
import { EventTimelineTrack } from './event-timeline-track'
import { ReuiTimelineIndicator } from './reui-timeline-indicator'
import { ReuiTimelineSeparator } from './reui-timeline-separator'
import styles from './event-timeline-list.module.css'

export function EventTimelineListSkeleton({ view }: { view: TimelineView }) {
  return (
    <EventTimelineTrack view={view} loading>
      {Array.from({ length: 3 }, (_, index) => (
        <li key={index} className={styles.milestone}>
          <ReuiTimelineSeparator className={styles.separator} />
          <ReuiTimelineIndicator className={styles.marker} />
          <Skeleton className={cn(styles.card, 'h-28 rounded-xl motion-reduce:animate-none')} />
        </li>
      ))}
    </EventTimelineTrack>
  )
}
