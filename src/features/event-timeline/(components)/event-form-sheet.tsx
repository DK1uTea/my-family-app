'use client'

import { useEffect, useRef } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslations } from 'next-intl'
import { X } from 'lucide-react'
import type { EventFormValues } from '../(helpers)/event-form-schema'
import { eventFormSchema } from '../(helpers)/event-form-schema'
import type { EventParticipant, TimelineEvent } from '../(hooks)/use-event-timeline'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/shared/components/ui/sheet'
import { EventParticipantsField } from './event-participants-field'

type Props = {
  mode: 'create' | 'edit'
  open: boolean
  busy: boolean
  members?: EventParticipant[]
  membersLoading: boolean
  membersError: boolean
  membersRetrying: boolean
  initialEvent?: TimelineEvent
  onRetryMembers: () => void
  onOpenChange: (open: boolean) => void
  onSubmit: (values: EventFormValues) => void
}

const FORM_IDS = { create: 'event-create-form', edit: 'event-edit-form' } as const
const FIELD_IDS = {
  title: 'event-title', date: 'event-date', description: 'event-description',
  location: 'event-location', thumbnail: 'event-thumbnail-link', albums: 'event-album-links',
} as const

export function EventFormSheet({
  mode, open, busy, members, membersLoading, membersError, membersRetrying, initialEvent,
  onOpenChange, onSubmit, onRetryMembers,
}: Props) {
  const t = useTranslations('eventTimeline')
  const form = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      title: '', eventDate: '', description: '', location: '',
      participantIds: [], thumbnailLink: '', albumLinksText: '',
    },
  })
  const { register, watch, setValue, reset, handleSubmit, formState: { errors } } = form
  const initialized = useRef<{ mode: Props['mode']; eventId?: string } | null>(null)
  const canSubmit = !busy && !membersLoading && !membersError && Array.isArray(members) && members.length > 0

  useEffect(() => {
    if (!open) {
      initialized.current = null
      return
    }
    const eventId = initialEvent?.id
    if (initialized.current?.mode === mode && initialized.current.eventId === eventId) return
    initialized.current = { mode, eventId }

    reset({
      title: initialEvent?.title ?? '',
      eventDate: initialEvent?.eventDate ?? '',
      description: initialEvent?.description ?? '',
      location: initialEvent?.location ?? '',
      participantIds: Array.isArray(initialEvent?.participants)
        ? initialEvent.participants.map((participant) => participant.id)
        : [],
      thumbnailLink: initialEvent?.thumbnailLink ?? '',
      albumLinksText: '',
    })
  }, [initialEvent, mode, open, reset])

  const formId = FORM_IDS[mode]
  const title = mode === 'create' ? t('createTitle') : t('editTitle')

  function translateError(message?: string) {
    return message ? t(message as Parameters<typeof t>[0]) : undefined
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className="gap-0 overflow-hidden p-0 sm:max-w-xl"
        showCloseButton={false}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          const content = event.currentTarget as HTMLElement
          content.querySelector<HTMLElement>('[data-slot="sheet-title"]')?.focus()
        }}
      >
        <SheetHeader className="border-b border-border">
          <SheetTitle tabIndex={-1}>{title}</SheetTitle>
          <SheetDescription>{t('formDescription')}</SheetDescription>
          <SheetClose asChild>
            <Button type="button" variant="ghost" size="icon-sm" aria-label={mode === 'create' ? t('closeDrawer') : t('closeEditDrawer')} className="absolute top-3 right-3">
              <X aria-hidden="true" />
            </Button>
          </SheetClose>
        </SheetHeader>
        <form id={formId} noValidate onSubmit={handleSubmit((values) => { if (canSubmit) onSubmit(values) })} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto _custom-scroll p-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={FIELD_IDS.title}>{t('eventTitle')}<span aria-hidden="true" className="text-destructive"> *</span></Label>
            <Input {...register('title')} id={FIELD_IDS.title} data-testid="event-title-input" translate="no" required maxLength={200} placeholder={t('eventTitlePlaceholder')} aria-invalid={errors.title ? true : undefined} error={translateError(errors.title?.message)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={FIELD_IDS.date}>{t('eventDate')}<span aria-hidden="true" className="text-destructive"> *</span></Label>
            <Input {...register('eventDate')} id={FIELD_IDS.date} data-testid="event-date-input" translate="no" type="date" required aria-invalid={errors.eventDate ? true : undefined} error={translateError(errors.eventDate?.message)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={FIELD_IDS.description}>{t('descriptionField')}</Label>
            <Textarea {...register('description')} id={FIELD_IDS.description} data-testid="event-description-input" translate="no" maxLength={5000} placeholder={t('descriptionPlaceholder')} aria-invalid={errors.description ? true : undefined} aria-describedby={errors.description ? `${FIELD_IDS.description}-error` : undefined} />
            {errors.description ? <p id={`${FIELD_IDS.description}-error`} role="alert" className="text-xs text-destructive">{translateError(errors.description.message)}</p> : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={FIELD_IDS.location}>{t('location')}</Label>
            <Input {...register('location')} id={FIELD_IDS.location} translate="no" maxLength={500} placeholder={t('locationPlaceholder')} aria-invalid={errors.location ? true : undefined} error={translateError(errors.location?.message)} />
          </div>
          <EventParticipantsField
            members={members}
            loading={membersLoading}
            loadError={membersError}
            retrying={membersRetrying}
            onRetry={onRetryMembers}
            value={watch('participantIds')}
            disabled={busy || membersLoading}
            error={translateError(errors.participantIds?.message)}
            onChange={(participantIds) => setValue('participantIds', participantIds, { shouldValidate: true })}
          />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={FIELD_IDS.thumbnail}>{t('thumbnailLink')}</Label>
            <Input {...register('thumbnailLink')} id={FIELD_IDS.thumbnail} translate="no" type="url" placeholder={t('thumbnailLinkPlaceholder')} aria-invalid={errors.thumbnailLink ? true : undefined} error={translateError(errors.thumbnailLink?.message)} />
          </div>
          {mode === 'create' ? <div className="flex flex-col gap-1.5">
            <Label htmlFor={FIELD_IDS.albums}>{t('albumLinks')}</Label>
            <Textarea
              {...register('albumLinksText')} id={FIELD_IDS.albums} translate="no"
              placeholder={t('albumLinksPlaceholder')} aria-invalid={errors.albumLinksText ? true : undefined}
              aria-describedby={`${FIELD_IDS.albums}-hint${errors.albumLinksText ? ` ${FIELD_IDS.albums}-error` : ''}`}
            />
            <p id={`${FIELD_IDS.albums}-hint`} className="text-xs text-muted-foreground">{t('albumLinksHint')}</p>
            {errors.albumLinksText ? <p id={`${FIELD_IDS.albums}-error`} role="alert" className="text-xs text-destructive">{translateError(errors.albumLinksText.message)}</p> : null}
          </div> : null}
        </form>
        <SheetFooter className="flex-row justify-end border-t border-border">
          <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>{t('cancel')}</Button>
          <Button type="submit" form={formId} data-testid={mode === 'create' ? 'event-submit-button' : 'event-update-submit-button'} disabled={!canSubmit}>
            {busy ? (mode === 'create' ? t('creating') : t('savingChanges')) : (mode === 'create' ? t('saveEvent') : t('saveChanges'))}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
