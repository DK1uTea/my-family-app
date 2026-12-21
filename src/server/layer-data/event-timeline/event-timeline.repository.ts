import "server-only";

import type {
  CreateTimelineEventResult,
  TimelineEventCreate,
  TimelineEventUpdate,
  TimelineEventList,
  TimelineEventRecord,
  TimelineParticipantRecord,
  UpdateTimelineEventResult,
} from "./event-timeline.types";

export interface EventTimelineRepository {
  findTenantIdForUser(userId: string): Promise<string | null>;
  listEvents(tenantId: string, page: number, limit: number): Promise<TimelineEventList>;
  findEvent(tenantId: string, eventId: string): Promise<TimelineEventRecord | null>;
  listParticipants(tenantId: string): Promise<TimelineParticipantRecord[]>;
  createEvent(
    actorId: string,
    tenantId: string,
    payload: TimelineEventCreate,
  ): Promise<CreateTimelineEventResult>;
  updateEvent(
    tenantId: string,
    eventId: string,
    payload: TimelineEventUpdate,
  ): Promise<UpdateTimelineEventResult>;
}
