'use client'

import { X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { formatCalendarDate } from '@/lib/date-utils'
import { useDateFormat } from '@/shared/stores/use-user-store'
import { Button } from '@/shared/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/shared/components/ui/sheet'
import { getEventParticipantName } from '../(helpers)/event-participant-name'
import type { TimelineEvent } from '../(hooks)/use-event-timeline'
import { EventDetail } from './event-detail'
import { EventDetailsSheetSkeleton } from './event-details-sheet-skeleton'

type Props = {
  open: boolean
  event?: TimelineEvent
  isLoading: boolean
  isError: boolean
  canEdit: boolean
  onOpenChange: (open: boolean) => void
  onEdit: () => void
}

export function EventDetailsSheet({ open, event, isLoading, isError, canEdit, onOpenChange, onEdit }: Props) {
  const t = useTranslations('eventTimeline')
  const dateFormat = useDateFormat()
  const participants = Array.isArray(event?.participants) ? event.participants : []
  const albumLinks = Array.isArray(event?.albumLinks) ? event.albumLinks : []

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className="gap-0 overflow-hidden p-0 sm:max-w-xl"
        showCloseButton={false}
        onOpenAutoFocus={(focusEvent) => {
          focusEvent.preventDefault()
          const content = focusEvent.currentTarget as HTMLElement
          content.querySelector<HTMLElement>('[data-slot="sheet-title"]')?.focus()
        }}
      >
        <SheetHeader className="border-b border-border">
          <SheetTitle tabIndex={-1} data-testid="event-details-title">
            {event?.title ?? t('detailsTitle')}
          </SheetTitle>
          <SheetDescription>{t('detailsDescription')}</SheetDescription>
          <SheetClose asChild>
            <Button type="button" variant="ghost" size="icon-sm" aria-label={t('closeDetails')} className="absolute top-3 right-3">
              <X aria-hidden="true" />
            </Button>
          </SheetClose>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto _custom-scroll p-4">
          {isLoading ? <EventDetailsSheetSkeleton message={t('loadingDetails')} /> : null}
          {isError ? <p role="alert" className="text-destructive">{t('detailsLoadError')}</p> : null}
          {event ? <dl className="space-y-4">
            <EventDetail label={t('eventDate')}>
              {formatCalendarDate(event.eventDate, dateFormat)}
            </EventDetail>
            <EventDetail label={t('descriptionField')}>
              {event.description || t('noDescription')}
            </EventDetail>
            <EventDetail label={t('location')}>
              {event.location || t('noLocation')}
            </EventDetail>
            <EventDetail label={t('participants')}>
              {participants.length
                ? participants.map(getEventParticipantName).join(', ')
                : t('noParticipants')}
            </EventDetail>
            <EventDetail label={t('thumbnailLink')}>
              {event.thumbnailLink
                ? <a className="break-all underline" href={event.thumbnailLink} target="_blank" rel="noreferrer">{event.thumbnailLink}</a>
                : t('noThumbnail')}
            </EventDetail>
            <EventDetail label={t('albumLinks')}>
              {albumLinks.length ? <ul className="list-inside list-disc space-y-1">
                {albumLinks.map((link) => <li key={link} className="break-all">
                  <a className="underline" href={link} target="_blank" rel="noreferrer">{link}</a>
                </li>)}
              </ul> : t('noAlbums')}
            </EventDetail>
          </dl> : null}
        </div>
        {canEdit && event ? <SheetFooter className="border-t border-border">
          <Button type="button" data-testid="event-edit-button" onClick={onEdit}>{t('editEvent')}</Button>
        </SheetFooter> : null}
      </SheetContent>
    </Sheet>
  )
}
