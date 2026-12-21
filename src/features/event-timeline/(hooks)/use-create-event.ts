'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiProxy } from '@/lib/api'
import { eventTimelineQueryKey, type TimelineEvent } from './use-event-timeline'
import type { EventFormValues } from '../(helpers)/event-form-schema'

type EventResponse = { data: { event: TimelineEvent } }

export type CreateEventPayload = Omit<EventFormValues, 'albumLinksText'> & {
  albumLinks: string[]
}

export function useCreateEvent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: CreateEventPayload) =>
      (await apiProxy.post<EventResponse>(
        '/event-timeline/events', payload, { _skipToast: true } as object,
      )).data.data.event,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventTimelineQueryKey }),
  })
}
