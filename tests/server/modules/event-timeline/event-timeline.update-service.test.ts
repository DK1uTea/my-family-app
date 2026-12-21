import { describe, expect, it, vi } from "vitest";
import { EventTimelineService } from "@/server/modules/event-timeline/event-timeline.service";
import type { EventTimelineRepository } from "@/server/layer-data/event-timeline";

vi.mock("server-only", () => ({}));
vi.mock("@/server/layer-data/event-timeline", () => ({ eventTimelineRepository: {} }));

const existingAlbumLinks = ["https://drive.google.com/drive/folders/family-album"];
const updatedEvent = {
  id: "22222222-2222-4222-8222-222222222222",
  title: "Updated family trip",
  eventDate: "2026-11-14",
  description: "Updated story",
  location: "Da Nang",
  thumbnailLink: null,
  participants: [],
  albumLinks: existingAlbumLinks,
  createdBy: "creator-a",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-11-14T00:00:00.000Z"),
};

const payload = {
  title: updatedEvent.title,
  eventDate: updatedEvent.eventDate,
  description: updatedEvent.description,
  location: updatedEvent.location,
  participantIds: ["11111111-1111-4111-8111-111111111111"],
  thumbnailLink: null,
};

function createService(result: unknown) {
  const repository = {
    updateEvent: vi.fn(async () => result),
  } as unknown as EventTimelineRepository;
  return { service: new EventTimelineService(repository), repository };
}

describe("EventTimelineService.updateEvent", () => {
  it("updates metadata and participants within the actor tenant, preserving album links", async () => {
    const { service, repository } = createService({ kind: "updated", event: updatedEvent });

    const result = await service.updateEvent(
      "actor-a",
      "family-a",
      updatedEvent.id,
      payload,
    );

    expect(repository.updateEvent).toHaveBeenCalledWith("family-a", updatedEvent.id, payload);
    expect(result).toMatchObject({ kind: "updated", event: { albumLinks: existingAlbumLinks } });
  });

  it("returns participant validation failures from the tenant-scoped update", async () => {
    const { service } = createService({ kind: "participants_invalid" });

    await expect(service.updateEvent("actor-a", "family-a", updatedEvent.id, payload))
      .resolves.toEqual({ kind: "participants_invalid" });
  });

  it("returns not found for a missing or cross-tenant event", async () => {
    const { service } = createService({ kind: "not_found" });

    await expect(service.updateEvent("actor-a", "family-a", updatedEvent.id, payload))
      .resolves.toEqual({ kind: "not_found" });
  });
});
