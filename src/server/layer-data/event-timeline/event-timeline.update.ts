import "server-only";

import { and, asc, eq, inArray } from "drizzle-orm";
import { nowUtc } from "@/lib/date-utils";
import {
  timelineEventAlbumLinks,
  timelineEventParticipants,
  timelineEvents,
  users,
} from "@/server/drizzle/schema";
import { db } from "@/server/third-party/drizzle/client";
import type {
  TimelineEventRecord,
  TimelineEventUpdate,
  UpdateTimelineEventResult,
} from "./event-timeline.types";

export function updateTimelineEvent(
  tenantId: string,
  eventId: string,
  payload: TimelineEventUpdate,
): Promise<UpdateTimelineEventResult> {
  return db.transaction(async (tx): Promise<UpdateTimelineEventResult> => {
    const [existing] = await tx.select({ id: timelineEvents.id })
      .from(timelineEvents)
      .where(and(eq(timelineEvents.id, eventId), eq(timelineEvents.tenantId, tenantId)))
      .limit(1);
    if (!existing) return { kind: "not_found" };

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

    const [event] = await tx.update(timelineEvents).set({
      title: payload.title,
      eventDate: payload.eventDate,
      description: payload.description,
      location: payload.location,
      thumbnailLink: payload.thumbnailLink,
      updatedAt: nowUtc(),
    }).where(and(eq(timelineEvents.id, eventId), eq(timelineEvents.tenantId, tenantId)))
      .returning();

    await tx.delete(timelineEventParticipants)
      .where(eq(timelineEventParticipants.eventId, eventId));
    await tx.insert(timelineEventParticipants).values(
      payload.participantIds.map((userId) => ({ eventId, userId })),
    );
    const links = await tx.select({ url: timelineEventAlbumLinks.url })
      .from(timelineEventAlbumLinks)
      .where(eq(timelineEventAlbumLinks.eventId, eventId))
      .orderBy(asc(timelineEventAlbumLinks.position));

    const result: TimelineEventRecord = {
      ...event,
      participants,
      albumLinks: links.map((link) => link.url),
    };
    return { kind: "updated", event: result };
  });
}
