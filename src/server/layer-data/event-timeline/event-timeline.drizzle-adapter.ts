import "server-only";

import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
import {
  timelineEventAlbumLinks,
  timelineEventParticipants,
  timelineEvents,
  users,
} from "@/server/drizzle/schema";
import { db } from "@/server/third-party/drizzle/client";
import type { EventTimelineRepository } from "./event-timeline.repository";
import { updateTimelineEvent } from "./event-timeline.update";
import type {
  CreateTimelineEventResult,
  UpdateTimelineEventResult,
  TimelineEventCreate,
  TimelineEventList,
  TimelineEventRecord,
  TimelineEventUpdate,
  TimelineParticipantRecord,
} from "./event-timeline.types";

type EventRow = typeof timelineEvents.$inferSelect;

function participantRecord(row: TimelineParticipantRecord): TimelineParticipantRecord {
  return row;
}

async function attachRelations(
  tenantId: string,
  rows: EventRow[],
): Promise<TimelineEventRecord[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const [participants, links] = await Promise.all([
    db.select({
      eventId: timelineEventParticipants.eventId,
      id: users.id,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
    })
      .from(timelineEventParticipants)
      .innerJoin(users, eq(users.id, timelineEventParticipants.userId))
      .innerJoin(timelineEvents, eq(timelineEvents.id, timelineEventParticipants.eventId))
      .where(and(eq(timelineEvents.tenantId, tenantId), inArray(timelineEventParticipants.eventId, ids)))
      .orderBy(asc(users.firstName), asc(users.lastName), asc(users.id)),
    db.select({ eventId: timelineEventAlbumLinks.eventId, url: timelineEventAlbumLinks.url })
      .from(timelineEventAlbumLinks)
      .innerJoin(timelineEvents, eq(timelineEvents.id, timelineEventAlbumLinks.eventId))
      .where(and(eq(timelineEvents.tenantId, tenantId), inArray(timelineEventAlbumLinks.eventId, ids)))
      .orderBy(asc(timelineEventAlbumLinks.position)),
  ]);
  const participantsByEvent = new Map<string, TimelineParticipantRecord[]>();
  const linksByEvent = new Map<string, string[]>();
  for (const participant of participants) {
    const list = participantsByEvent.get(participant.eventId) ?? [];
    list.push(participantRecord(participant));
    participantsByEvent.set(participant.eventId, list);
  }
  for (const link of links) {
    const list = linksByEvent.get(link.eventId) ?? [];
    list.push(link.url);
    linksByEvent.set(link.eventId, list);
  }
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    eventDate: row.eventDate,
    description: row.description,
    location: row.location,
    thumbnailLink: row.thumbnailLink,
    participants: participantsByEvent.get(row.id) ?? [],
    albumLinks: linksByEvent.get(row.id) ?? [],
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }));
}

export class DrizzleEventTimelineRepository implements EventTimelineRepository {
  async findTenantIdForUser(userId: string): Promise<string | null> {
    const [user] = await db.select({ tenantId: users.tenantId }).from(users)
      .where(eq(users.id, userId)).limit(1);
    return user?.tenantId ?? null;
  }

  async listEvents(tenantId: string, page: number, limit: number): Promise<TimelineEventList> {
    const where = eq(timelineEvents.tenantId, tenantId);
    const [rows, totals] = await Promise.all([
      db.select().from(timelineEvents).where(where)
        .orderBy(desc(timelineEvents.eventDate), asc(timelineEvents.id))
        .limit(limit).offset((page - 1) * limit),
      db.select({ total: count() }).from(timelineEvents).where(where),
    ]);
    return {
      items: await attachRelations(tenantId, rows),
      total: totals[0]?.total ?? 0,
      page,
      limit,
    };
  }

  async findEvent(tenantId: string, eventId: string): Promise<TimelineEventRecord | null> {
    const rows = await db.select().from(timelineEvents)
      .where(and(eq(timelineEvents.id, eventId), eq(timelineEvents.tenantId, tenantId)))
      .limit(1);
    return (await attachRelations(tenantId, rows))[0] ?? null;
  }

  async listParticipants(tenantId: string): Promise<TimelineParticipantRecord[]> {
    return db.select({
      id: users.id,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
    }).from(users).where(eq(users.tenantId, tenantId))
      .orderBy(asc(users.firstName), asc(users.lastName), asc(users.id));
  }

  async createEvent(
    actorId: string,
    tenantId: string,
    payload: TimelineEventCreate,
  ): Promise<CreateTimelineEventResult> {
    return db.transaction(async (tx): Promise<CreateTimelineEventResult> => {
      const participants = await tx.select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      }).from(users)
        .where(and(eq(users.tenantId, tenantId), inArray(users.id, payload.participantIds)));
      if (participants.length !== payload.participantIds.length) {
        return { kind: "participants_invalid" };
      }
      const [event] = await tx.insert(timelineEvents).values({
        tenantId,
        title: payload.title,
        eventDate: payload.eventDate,
        description: payload.description,
        location: payload.location,
        thumbnailLink: payload.thumbnailLink,
        createdBy: actorId,
      }).returning();
      await tx.insert(timelineEventParticipants).values(
        payload.participantIds.map((userId) => ({ eventId: event.id, userId })),
      );
      if (payload.albumLinks.length > 0) {
        await tx.insert(timelineEventAlbumLinks).values(payload.albumLinks.map((url, position) => ({
          eventId: event.id,
          url,
          position,
        })));
      }
      return {
        kind: "created",
        event: {
          ...event,
          participants: participants.map(participantRecord),
          albumLinks: payload.albumLinks,
        },
      };
    });
  }

  updateEvent(
    tenantId: string,
    eventId: string,
    payload: TimelineEventUpdate,
  ): Promise<UpdateTimelineEventResult> {
    return updateTimelineEvent(tenantId, eventId, payload);
  }
}

export const eventTimelineRepository = new DrizzleEventTimelineRepository();
