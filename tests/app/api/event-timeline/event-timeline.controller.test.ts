import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { findTenantIdForUser, listEvents, getEvent, listParticipants, createEvent } = vi.hoisted(() => ({
  findTenantIdForUser: vi.fn(),
  listEvents: vi.fn(),
  getEvent: vi.fn(),
  listParticipants: vi.fn(),
  createEvent: vi.fn(),
}));

vi.mock("@/server/modules/event-timeline", async () => {
  const { createTimelineEventSchema } = await import(
    "@/server/modules/event-timeline/event-timeline.validation"
  );
  return {
    createTimelineEventSchema,
    eventTimelineService: { findTenantIdForUser, listEvents, getEvent, listParticipants, createEvent },
  };
});

import { eventTimelineController } from "@/app/api/event-timeline/event-timeline.controller";

const event = {
  id: "11111111-1111-4111-8111-111111111111",
  title: "Family trip",
  eventDate: "2026-11-13",
  description: null,
  location: null,
  thumbnailLink: null,
  participants: [],
  albumLinks: [],
  createdBy: "actor-a",
  createdAt: new Date("2026-11-13T00:00:00.000Z"),
  updatedAt: new Date("2026-11-13T00:00:00.000Z"),
};

function postRequest(body: unknown) {
  return new NextRequest("http://localhost/api/event-timeline/events", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

const validPayload = {
  title: "Family trip",
  eventDate: "2026-11-13",
  participantIds: ["11111111-1111-4111-8111-111111111111"],
};

describe("event timeline API controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findTenantIdForUser.mockResolvedValue("family-a");
  });

  it("lists tenant events with default pagination metadata", async () => {
    listEvents.mockResolvedValue({ items: [event], total: 1, page: 1, limit: 10 });

    const response = await eventTimelineController.listEvents(
      new NextRequest("http://localhost/api/event-timeline/events"),
      "actor-a",
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      data: {
        items: [{ id: event.id, title: event.title, createdAt: event.createdAt.toISOString() }],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      },
    });
    expect(listEvents).toHaveBeenCalledWith("family-a", 1, 10);
  });

  it("rejects invalid pagination before listing events", async () => {
    const response = await eventTimelineController.listEvents(
      new NextRequest("http://localhost/api/event-timeline/events?page=0"),
      "actor-a",
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error_code: "EVENT_TIMELINE_PAGINATION_INVALID",
    });
    expect(listEvents).not.toHaveBeenCalled();
  });

  it("returns not found for an event outside the actor tenant", async () => {
    getEvent.mockResolvedValue(null);

    const response = await eventTimelineController.getEvent(
      new NextRequest("http://localhost/api/event-timeline/events/22222222-2222-4222-8222-222222222222"),
      "actor-a",
      { params: Promise.resolve({ id: "22222222-2222-4222-8222-222222222222" }) },
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({ error_code: "EVENT_TIMELINE_EVENT_NOT_FOUND" });
    expect(getEvent).toHaveBeenCalledWith("family-a", "22222222-2222-4222-8222-222222222222");
  });

  it("lists only participants from the actor tenant", async () => {
    listParticipants.mockResolvedValue([{ id: "member-a", firstName: "A", lastName: "Member", email: "a@example.com" }]);

    const response = await eventTimelineController.listParticipants(
      new NextRequest("http://localhost/api/event-timeline/participants"),
      "actor-a",
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ data: { items: [{ id: "member-a" }] } });
    expect(listParticipants).toHaveBeenCalledWith("family-a");
  });

  it("creates an event and maps omitted optional fields to null or an empty list", async () => {
    createEvent.mockResolvedValue({ kind: "created", event });

    const response = await eventTimelineController.createEvent(postRequest(validPayload), "actor-a");

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      data: { event: { id: event.id, title: event.title, createdAt: event.createdAt.toISOString() } },
    });
    expect(createEvent).toHaveBeenCalledWith("actor-a", "family-a", {
      ...validPayload,
      description: null,
      location: null,
      thumbnailLink: null,
      albumLinks: [],
    });
  });

  it("rejects participant IDs from outside the actor tenant", async () => {
    createEvent.mockResolvedValue({ kind: "participants_invalid" });

    const response = await eventTimelineController.createEvent(postRequest(validPayload), "actor-a");

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error_code: "EVENT_TIMELINE_PARTICIPANTS_INVALID",
    });
  });

  it("rejects client-supplied tenant data", async () => {
    const response = await eventTimelineController.createEvent(
      postRequest({ ...validPayload, tenantId: "family-b" }),
      "actor-a",
    );

    expect(response.status).toBe(400);
    expect(createEvent).not.toHaveBeenCalled();
  });

  it("denies an authenticated identity without a tenant", async () => {
    findTenantIdForUser.mockResolvedValue(null);

    const response = await eventTimelineController.listParticipants(
      new NextRequest("http://localhost/api/event-timeline/participants"),
      "platform-user",
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({ error_code: "EVENT_TIMELINE_TENANT_REQUIRED" });
    expect(listParticipants).not.toHaveBeenCalled();
  });
});
