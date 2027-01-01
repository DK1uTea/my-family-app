'use client'

import { useQuery } from '@tanstack/react-query'
import { apiProxy } from '@/lib/api'
import type { PaginationType } from '@/shared/types/pagination-type'

export type EventParticipant = {
  id: string
  firstName?: string | null
  lastName?: string | null
  email: string
}

export type TimelineEvent = {
  id: string
  title: string
  eventDate: string
  description: string | null
  location: string | null
  thumbnailLink: string | null
  participants: EventParticipant[]
  albumLinks: string[]
  createdBy: string
  createdAt: string
  updatedAt: string
}

export type TimelineEventPage = { items: TimelineEvent[]; pagination: PaginationType }
export const eventTimelineQueryKey = ['event-timeline', 'events']
export const eventDetailQueryKey = [...eventTimelineQueryKey, 'detail']
export const eventParticipantsQueryKey = ['event-timeline', 'participants']

export function useEventTimeline(page: number, limit: number) {
  return useQuery({
    queryKey: [...eventTimelineQueryKey, page, limit],
    queryFn: async () => {
      const response = await apiProxy.get<{ data: TimelineEventPage }>(
        '/event-timeline/events', { params: { page, limit } },
      )
      return response.data.data
    },
  })
}

export function useEventDetails(id: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: [...eventDetailQueryKey, id],
    enabled: Boolean(id) && enabled,
    queryFn: async () => {
      const response = await apiProxy.get<{ data: { event: TimelineEvent } }>(
        `/event-timeline/events/${id}`,
      )
      return response.data.data.event
    },
  })
}

export function useEventParticipants(enabled: boolean) {
  return useQuery({
    queryKey: eventParticipantsQueryKey,
    enabled,
    throwOnError: false,
    queryFn: async () => {
      const response = await apiProxy.get<{ data: { items: EventParticipant[] } }>(
        '/event-timeline/participants',
      )
      return response.data.data.items
    },
  })
}
