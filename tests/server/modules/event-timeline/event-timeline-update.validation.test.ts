import { describe, expect, it } from "vitest";
import { updateTimelineEventSchema } from "@/server/modules/event-timeline/event-timeline.validation";

const completeUpdate = {
  title: "Updated family trip",
  eventDate: "2026-11-14",
  description: "Updated story",
  location: "Da Nang",
  participantIds: ["11111111-1111-4111-8111-111111111111"],
  thumbnailLink: "https://example.test/cover.jpg",
};

describe("updateTimelineEventSchema", () => {
  it("accepts a complete metadata replacement without album links", () => {
    expect(updateTimelineEventSchema.safeParse(completeUpdate).success).toBe(true);
  });

  it("requires title, calendar date, and at least one participant", () => {
    expect(updateTimelineEventSchema.safeParse({ ...completeUpdate, title: " " }).success).toBe(false);
    expect(updateTimelineEventSchema.safeParse({ ...completeUpdate, eventDate: "2026-02-30" }).success).toBe(false);
    expect(updateTimelineEventSchema.safeParse({ ...completeUpdate, participantIds: [] }).success).toBe(false);
  });

  it("rejects partial updates and client-supplied album link changes", () => {
    const { participantIds: _participantIds, ...partial } = completeUpdate;
    expect(updateTimelineEventSchema.safeParse(partial).success).toBe(false);
    expect(updateTimelineEventSchema.safeParse({ ...completeUpdate, albumLinks: [] }).success).toBe(false);
  });

  it("validates the replacement thumbnail URL", () => {
    expect(updateTimelineEventSchema.safeParse({ ...completeUpdate, thumbnailLink: "http://example.test/photo.jpg" }).success)
      .toBe(false);
  });
});
