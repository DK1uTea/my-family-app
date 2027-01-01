'use client'

import { CalendarDays } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/shared/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from '@/shared/components/ui/empty'
import { Pagination } from '@/shared/components/ui/pagination'
import type { PaginationType } from '@/shared/types/pagination-type'
import type { TimelineView } from '../(helpers)/timeline-views'
import type { TimelineEvent } from '../(hooks)/use-event-timeline'
import { EventTimelineListSkeleton } from './event-timeline-list-skeleton'
import { EventTimelineMilestone } from './event-timeline-milestone'
import { EventTimelineTrack } from './event-timeline-track'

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
        {isLoading && !isError ? <EventTimelineListSkeleton view={view} /> : null}
        {!isLoading && !isError && items.length === 0 ? (
          <Empty className="min-h-56">
            <EmptyMedia><CalendarDays className="size-12 text-primary opacity-40" aria-hidden="true" /></EmptyMedia>
            <EmptyHeader>
              <h2 className="text-lg font-semibold">{t('emptyTitle')}</h2>
              <EmptyDescription>{t('emptyDescription')}</EmptyDescription>
            </EmptyHeader>
            {canCreate ? <Button type="button" onClick={onCreate}>{t('createEvent')}</Button> : null}
          </Empty>
        ) : null}
        {!isLoading && !isError && items.length > 0 ? (
          <EventTimelineTrack view={view}>
            {items.map((event) => (
              <EventTimelineMilestone key={event.id} event={event} onSelect={onSelectEvent} />
            ))}
          </EventTimelineTrack>
        ) : null}
      </div>
      {!isError && items.length > 0 ? (
        <Pagination
          currentPage={page}
          totalPages={pagination?.totalPages ?? 0}
          disabled={isLoading}
          onPageChange={onPageChange}
          variant="compact"
          className="sm:mx-0 sm:justify-end"
        />
      ) : null}
    </div>
  )
}
