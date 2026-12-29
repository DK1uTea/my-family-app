'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiProxy } from '@/lib/api'
import type { EventFormValues } from '../(helpers)/event-form-schema'
import { eventDetailQueryKey, eventTimelineQueryKey, type TimelineEvent } from './use-event-timeline'

export type UpdateEventPayload = {
  id: string
  payload: Omit<EventFormValues, 'albumLinksText'>
}

type EventResponse = { data: { event: TimelineEvent } }

export function useUpdateEvent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, payload }: UpdateEventPayload) =>
      (await apiProxy.put<EventResponse>(
        `/event-timeline/events/${id}`, payload, { _skipToast: true } as object,
      )).data.data.event,
    onSuccess: (event) => Promise.all([
      queryClient.invalidateQueries({ queryKey: eventTimelineQueryKey }),
      queryClient.setQueryData([...eventDetailQueryKey, event.id], event),
    ]),
  })
}
