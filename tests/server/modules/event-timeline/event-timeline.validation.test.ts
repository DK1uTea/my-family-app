import { describe, expect, it } from "vitest";
import { createTimelineEventSchema } from "@/server/modules/event-timeline/event-timeline.validation";

const validEvent = {
  title: "Family trip",
  eventDate: "2026-11-13",
  participantIds: ["11111111-1111-4111-8111-111111111111"],
};

describe("createTimelineEventSchema", () => {
  it("accepts required event fields and optional secure link references", () => {
    const result = createTimelineEventSchema.safeParse({
      ...validEvent,
      description: "A weekend together",
      location: "Da Nang",
      thumbnailLink: "https://example.com/cover.jpg",
      albumLinks: ["https://drive.google.com/drive/folders/family-trip"],
    });

    expect(result.success).toBe(true);
  });

  it("rejects a missing title, invalid calendar date, or empty participant list", () => {
    expect(createTimelineEventSchema.safeParse({ ...validEvent, title: " " }).success).toBe(false);
    expect(createTimelineEventSchema.safeParse({ ...validEvent, eventDate: "2026-02-30" }).success).toBe(false);
    expect(createTimelineEventSchema.safeParse({ ...validEvent, participantIds: [] }).success).toBe(false);
  });

  it("rejects non-HTTPS URLs and album URLs outside Google Drive", () => {
    expect(createTimelineEventSchema.safeParse({
      ...validEvent,
      thumbnailLink: "http://example.com/cover.jpg",
    }).success).toBe(false);
    expect(createTimelineEventSchema.safeParse({
      ...validEvent,
      albumLinks: ["https://example.com/album"],
    }).success).toBe(false);
  });

  it("treats a blank optional thumbnail link as omitted", () => {
    const result = createTimelineEventSchema.safeParse({ ...validEvent, thumbnailLink: "  " });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.thumbnailLink).toBeUndefined();
  });

  it("rejects unknown fields such as a client-supplied tenant ID", () => {
    expect(createTimelineEventSchema.safeParse({ ...validEvent, tenantId: "other-family" }).success)
      .toBe(false);
  });
});
