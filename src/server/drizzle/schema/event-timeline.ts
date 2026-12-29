import {
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants";
import { users } from "./users";

export const timelineEvents = pgTable("timeline_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: varchar("tenant_id", { length: 50 })
    .notNull().references(() => tenants.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 200 }).notNull(),
  eventDate: date("event_date", { mode: "string" }).notNull(),
  description: text("description"),
  location: text("location"),
  thumbnailLink: text("thumbnail_link"),
  createdBy: uuid("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index("idx_timeline_events_tenant_date").on(table.tenantId, table.eventDate, table.id),
]);

export const timelineEventParticipants = pgTable("timeline_event_participants", {
  eventId: uuid("event_id").notNull()
    .references(() => timelineEvents.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
}, (table) => [
  primaryKey({ columns: [table.eventId, table.userId] }),
  index("idx_timeline_event_participants_user_id").on(table.userId),
]);

export const timelineEventAlbumLinks = pgTable("timeline_event_album_links", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventId: uuid("event_id").notNull()
    .references(() => timelineEvents.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  position: integer("position").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index("idx_timeline_event_album_links_event_position").on(table.eventId, table.position),
  uniqueIndex("idx_timeline_event_album_links_unique_url").on(table.eventId, table.url),
]);

export type TimelineEvent = typeof timelineEvents.$inferSelect;
export type NewTimelineEvent = typeof timelineEvents.$inferInsert;
export type TimelineEventParticipant = typeof timelineEventParticipants.$inferSelect;
export type TimelineEventAlbumLink = typeof timelineEventAlbumLinks.$inferSelect;

