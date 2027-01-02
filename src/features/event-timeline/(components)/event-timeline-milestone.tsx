'use client'

import { useTranslations } from 'next-intl'
import { formatCalendarDate } from '@/lib/date-utils'
import { cn } from '@/lib/utils'
import { Button } from '@/shared/components/ui/button'
import { useDateFormat } from '@/shared/stores/use-user-store'
import { getEventParticipantName } from '../(helpers)/event-participant-name'
import type { TimelineEvent } from '../(hooks)/use-event-timeline'
import { ReuiTimelineDate } from './reui-timeline-date'
import { ReuiTimelineIndicator } from './reui-timeline-indicator'
import { ReuiTimelineSeparator } from './reui-timeline-separator'
import styles from './event-timeline-list.module.css'

type Props = {
  event: TimelineEvent
  onSelect: (event: TimelineEvent) => void
}

export function EventTimelineMilestone({ event, onSelect }: Props) {
  const t = useTranslations('eventTimeline')
  const dateFormat = useDateFormat()
  const participants = Array.isArray(event.participants)
    ? event.participants.map(getEventParticipantName).join(', ')
    : ''

  return (
    <li className={styles.milestone} data-slot="timeline-item" data-testid={`event-row-${event.id}`}>
      <ReuiTimelineSeparator className={styles.separator} />
      <ReuiTimelineIndicator className={styles.marker} />
      <div className={cn(styles.card, 'flex flex-col gap-1.5 rounded-xl border bg-background p-4')} data-slot="timeline-content">
        <ReuiTimelineDate dateTime={event.eventDate}>
          {formatCalendarDate(event.eventDate, dateFormat)}
        </ReuiTimelineDate>
        <Button
          type="button"
          variant="link"
          className="h-auto w-fit max-w-full justify-start p-0 text-left wrap-anywhere whitespace-normal motion-reduce:transform-none motion-reduce:transition-none"
          data-testid={`event-open-${event.id}`}
          onClick={() => onSelect(event)}
        >
          {event.title}
        </Button>
        <p className="line-clamp-2 text-sm wrap-anywhere text-muted-foreground">
          {participants || t('noParticipants')}
        </p>
        <p className="line-clamp-3 text-sm wrap-anywhere">
          {event.description || t('noDescription')}
        </p>
      </div>
    </li>
  )
}
