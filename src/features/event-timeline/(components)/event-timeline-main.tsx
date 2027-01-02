'use client'

import { useState } from 'react'
import { parseAsInteger, useQueryStates } from 'nuqs'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { Button } from '@/shared/components/ui/button'
import { PermissionKey } from '@/shared/constants/permissions'
import { useHasPermission } from '@/shared/stores/use-user-store'
import type { EventFormValues } from '../(helpers)/event-form-schema'
import { timelineViewParser } from '../(helpers)/timeline-views'
import { useCreateEvent } from '../(hooks)/use-create-event'
import { useEventDetails, useEventParticipants, useEventTimeline } from '../(hooks)/use-event-timeline'
import { useUpdateEvent } from '../(hooks)/use-update-event'
import { EventDetailsSheet } from './event-details-sheet'
import { EventFormSheet } from './event-form-sheet'
import { EventTimelineList } from './event-timeline-list'
import { EventTimelineViewToggle } from './event-timeline-view-toggle'

type DrawerState = { type: 'create' } | { type: 'details' | 'edit'; id: string } | null

export function EventTimelineMain() {
  const t = useTranslations('eventTimeline')
  const canCreate = useHasPermission(PermissionKey.EventTimeline.Create)
  const canEdit = useHasPermission(PermissionKey.EventTimeline.Edit)
  const [drawer, setDrawer] = useState<DrawerState>(null)
  const [{ page: pageParam, limit: limitParam, view: viewParam }, setQuery] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    limit: parseAsInteger.withDefault(10),
    view: timelineViewParser,
  })
  const page = Math.max(1, pageParam)
  const limit = Math.min(100, Math.max(1, limitParam))
  const view = viewParam ?? 'vertical'
  const eventsQuery = useEventTimeline(page, limit)
  const eventId = drawer && drawer.type !== 'create' ? drawer.id : undefined
  const detailsQuery = useEventDetails(eventId, Boolean(eventId))
  const formOpen = drawer?.type === 'create' || drawer?.type === 'edit'
  const participantsQuery = useEventParticipants(formOpen)
  const createEvent = useCreateEvent()
  const updateEvent = useUpdateEvent()

  function submitEvent(values: EventFormValues) {
    const { albumLinksText, ...payload } = values
    if (drawer?.type === 'edit') {
      updateEvent.mutate({ id: drawer.id, payload }, {
        onSuccess: () => {
          setDrawer(null)
          toast.success(t('updated'))
        },
      })
      return
    }
    const albumLinks = albumLinksText.split(/\r?\n/).map((link) => link.trim()).filter(Boolean)
    createEvent.mutate({ ...payload, albumLinks }, {
      onSuccess: () => {
        setDrawer(null)
        toast.success(t('created'))
      },
    })
  }

  return (
    <main className="min-w-0 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 data-testid="event-timeline-heading" className="text-3xl font-bold tracking-tight">{t('title')}</h1>
          <p className="mt-1 text-muted-foreground">{t('description')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <EventTimelineViewToggle view={view} onChange={(nextView) => { void setQuery({ view: nextView }) }} />
          {canCreate ? <Button type="button" data-testid="event-create-button" onClick={() => setDrawer({ type: 'create' })}>{t('createEvent')}</Button> : null}
        </div>
      </header>
      <section aria-label={t('title')}>
        <EventTimelineList
          view={view}
          events={eventsQuery.data?.items}
          pagination={eventsQuery.data?.pagination}
          page={page}
          isLoading={eventsQuery.isLoading}
          isError={eventsQuery.isError}
          canCreate={canCreate}
          onPageChange={(nextPage) => { void setQuery({ page: nextPage }, { history: 'push' }) }}
          onCreate={() => setDrawer({ type: 'create' })}
          onSelectEvent={(event) => setDrawer({ type: 'details', id: event.id })}
        />
      </section>
      <EventDetailsSheet
        open={drawer?.type === 'details'}
        event={detailsQuery.data}
        isLoading={detailsQuery.isLoading}
        isError={detailsQuery.isError}
        canEdit={canEdit}
        onOpenChange={(open) => { if (!open) setDrawer(null) }}
        onEdit={() => { if (eventId) setDrawer({ type: 'edit', id: eventId }) }}
      />
      <EventFormSheet
        mode={drawer?.type === 'edit' ? 'edit' : 'create'}
        open={formOpen}
        busy={drawer?.type === 'edit' ? updateEvent.isPending : createEvent.isPending}
        members={participantsQuery.data}
        membersLoading={participantsQuery.isLoading}
        membersError={participantsQuery.isError}
        membersRetrying={participantsQuery.isError && participantsQuery.isFetching}
        onRetryMembers={() => { void participantsQuery.refetch() }}
        initialEvent={drawer?.type === 'edit' ? detailsQuery.data : undefined}
        onOpenChange={(open) => { if (!open) setDrawer(null) }}
        onSubmit={submitEvent}
      />
    </main>
  )
}
