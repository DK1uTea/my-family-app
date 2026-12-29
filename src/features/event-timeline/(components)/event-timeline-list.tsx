'use client'

import { CalendarDays } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Button } from '@/shared/components/ui/button'
import { Pagination } from '@/shared/components/ui/pagination'
import { Skeleton } from '@/shared/components/ui/skeleton'
import type { PaginationType } from '@/shared/types/pagination-type'
import type { TimelineView } from '../(helpers)/timeline-views'
import type { TimelineEvent } from '../(hooks)/use-event-timeline'
import { EventTimelineMilestone } from './event-timeline-milestone'
import { EventTimelineTrack } from './event-timeline-track'
import { ReuiTimelineIndicator } from './reui-timeline-indicator'
import { ReuiTimelineSeparator } from './reui-timeline-separator'
import styles from './event-timeline-list.module.css'

type Props = {
  view: TimelineView
  events?: TimelineEvent[]
  pagination?: PaginationType
  page: number
  isLoading: boolean
  isError: boolean
  canCreate: boolean
  onPageChange: (page: number) => void
  onCreate: () => void
  onSelectEvent: (event: TimelineEvent) => void
}

export function EventTimelineList({
  view, events, pagination, page, isLoading, isError, canCreate, onPageChange, onCreate, onSelectEvent,
}: Props) {
  const t = useTranslations('eventTimeline')
  const items = Array.isArray(events) ? events : []

  return (
    <div className="space-y-4">
      {isLoading ? <p role="status" className="sr-only">{t('loading')}</p> : null}
      <div className="rounded-xl border bg-card" aria-busy={isLoading}>
        {isError ? <p role="alert" className="px-4 py-8 text-center text-destructive">{t('loadError')}</p> : null}
        {isLoading && !isError ? (
          <EventTimelineTrack view={view} loading>
            {Array.from({ length: 3 }, (_, index) => (
              <li key={index} className={styles.milestone}>
                <ReuiTimelineSeparator className={styles.separator} />
                <ReuiTimelineIndicator className={styles.marker} />
                <Skeleton className={cn(styles.card, 'h-28 rounded-xl motion-reduce:animate-none')} />
              </li>
            ))}
          </EventTimelineTrack>
        ) : null}
        {!isLoading && !isError && items.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center gap-3 px-4 text-center">
            <div className="rounded-full bg-muted p-3"><CalendarDays aria-hidden="true" /></div>
            <div>
              <h2 className="font-medium">{t('emptyTitle')}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t('emptyDescription')}</p>
            </div>
            {canCreate ? <Button type="button" onClick={onCreate}>{t('createEvent')}</Button> : null}
          </div>
        ) : null}
        {!isLoading && !isError && items.length > 0 ? (
          <EventTimelineTrack view={view}>
            {items.map((event) => (
              <EventTimelineMilestone key={event.id} event={event} onSelect={onSelectEvent} />
            ))}
          </EventTimelineTrack>
        ) : null}
      </div>
      <Pagination
        currentPage={page}
        totalPages={pagination?.totalPages ?? 0}
        disabled={isLoading}
        onPageChange={onPageChange}
        variant="compact"
        className="sm:mx-0 sm:justify-end"
      />
    </div>
  )
}
