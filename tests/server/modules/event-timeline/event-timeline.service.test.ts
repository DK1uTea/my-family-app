import { describe, expect, it, vi } from "vitest";
import { EventTimelineService } from "@/server/modules/event-timeline/event-timeline.service";
import type { EventTimelineRepository } from "@/server/layer-data/event-timeline";

vi.mock("server-only", () => ({}));
vi.mock("@/server/layer-data/event-timeline", () => ({ eventTimelineRepository: {} }));

function createService() {
  const repository = {
    findTenantIdForUser: vi.fn(async () => "family-a"),
    listEvents: vi.fn(async () => ({ items: [], total: 0, page: 1, limit: 10 })),
    findEvent: vi.fn(async () => null),
    listParticipants: vi.fn(async () => []),
    createEvent: vi.fn(async () => ({ kind: "participants_invalid" as const })),
  } as unknown as EventTimelineRepository;

  return { service: new EventTimelineService(repository), repository };
}

describe("EventTimelineService", () => {
  it("deduplicates participants and album links before creating an event", async () => {
    const { service, repository } = createService();
    const payload = {
      title: "Family trip",
      eventDate: "2026-11-13",
      description: null,
      location: null,
      participantIds: ["member-a", "member-b", "member-a"],
      thumbnailLink: null,
      albumLinks: ["https://drive.google.com/drive/folders/a", "https://drive.google.com/drive/folders/a"],
    };

    await service.createEvent("actor-a", "family-a", payload);

    expect(repository.createEvent).toHaveBeenCalledWith("actor-a", "family-a", {
      ...payload,
      participantIds: ["member-a", "member-b"],
      albumLinks: ["https://drive.google.com/drive/folders/a"],
    });
  });

  it("uses the actor tenant for list, detail, and participant queries", async () => {
    const { service, repository } = createService();

    await service.listEvents("family-a", 2, 25);
    await service.getEvent("family-a", "event-a");
    await service.listParticipants("family-a");

    expect(repository.listEvents).toHaveBeenCalledWith("family-a", 2, 25);
    expect(repository.findEvent).toHaveBeenCalledWith("family-a", "event-a");
    expect(repository.listParticipants).toHaveBeenCalledWith("family-a");
  });

  it("resolves a user's tenant for route handlers to scope subsequent calls", async () => {
    const { service } = createService();

    await expect(service.findTenantIdForUser("actor-a")).resolves.toBe("family-a");
  });
});
