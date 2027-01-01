'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { apiProxy } from '@/lib/api'
import { getErrorCode, getErrorMessage } from '@/lib/get-error-message'
import { eventTimelineQueryKey, type TimelineEvent } from './use-event-timeline'
import type { EventFormValues } from '../(helpers)/event-form-schema'

type EventResponse = { data: { event: TimelineEvent } }

export type CreateEventPayload = Omit<EventFormValues, 'albumLinksText'> & {
  albumLinks: string[]
}

export function useCreateEvent() {
  const t = useTranslations('eventTimeline')
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: CreateEventPayload) =>
      (await apiProxy.post<EventResponse>(
        '/event-timeline/events', payload, { _skipToast: true } as object,
      )).data.data.event,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventTimelineQueryKey }),
    onError: (error) => toast.error(getErrorMessage(getErrorCode(error), t('createError'))),
  })
}
