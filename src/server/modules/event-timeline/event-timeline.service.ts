import "server-only";

import {
  eventTimelineRepository,
  type EventTimelineRepository,
  type TimelineEventCreate,
  type TimelineEventUpdate,
} from "@/server/layer-data/event-timeline";

export class EventTimelineService {
  constructor(private readonly repo: EventTimelineRepository = eventTimelineRepository) {}

  findTenantIdForUser(userId: string): Promise<string | null> {
    return this.repo.findTenantIdForUser(userId);
  }

  listEvents(tenantId: string, page: number, limit: number) {
    return this.repo.listEvents(tenantId, page, limit);
  }

  getEvent(tenantId: string, eventId: string) {
    return this.repo.findEvent(tenantId, eventId);
  }

  listParticipants(tenantId: string) {
    return this.repo.listParticipants(tenantId);
  }

  createEvent(actorId: string, tenantId: string, payload: TimelineEventCreate) {
    const normalized = {
      ...payload,
      participantIds: [...new Set(payload.participantIds)],
      albumLinks: [...new Set(payload.albumLinks)],
    };
    return this.repo.createEvent(actorId, tenantId, normalized);
  }

  updateEvent(_actorId: string, tenantId: string, eventId: string, payload: TimelineEventUpdate) {
    return this.repo.updateEvent(tenantId, eventId, {
      ...payload,
      participantIds: [...new Set(payload.participantIds)],
    });
  }
}

export const eventTimelineService = new EventTimelineService();
