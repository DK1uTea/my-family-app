import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { findTenantIdForUser, updateEvent } = vi.hoisted(() => ({
  findTenantIdForUser: vi.fn(),
  updateEvent: vi.fn(),
}));

vi.mock("@/server/modules/event-timeline", async () => {
  const validation = await import("@/server/modules/event-timeline/event-timeline.validation");
  return {
    ...validation,
    eventTimelineService: { findTenantIdForUser, updateEvent },
  };
});

import { eventTimelineController } from "@/app/api/event-timeline/event-timeline.controller";

const eventId = "22222222-2222-4222-8222-222222222222";
const event = {
  id: eventId,
  title: "Updated family trip",
  eventDate: "2026-11-14",
  description: "Updated story",
  location: "Da Nang",
  thumbnailLink: null,
  participants: [],
  albumLinks: ["https://drive.google.com/drive/folders/family-album"],
  createdBy: "creator-a",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-11-14T00:00:00.000Z",
};
const requestBody = {
  title: event.title,
  eventDate: event.eventDate,
  description: event.description,
  location: event.location,
  participantIds: ["11111111-1111-4111-8111-111111111111"],
  thumbnailLink: "",
};

function putRequest(body: unknown) {
  return new NextRequest(`http://localhost/api/event-timeline/events/${eventId}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("event timeline update controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findTenantIdForUser.mockResolvedValue("family-a");
  });

  it("updates tenant event metadata and returns preserved album links", async () => {
    updateEvent.mockResolvedValue({ kind: "updated", event });

    const response = await eventTimelineController.updateEvent(
      putRequest(requestBody),
      "actor-a",
      { params: Promise.resolve({ id: eventId }) },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ data: { event } });
    expect(updateEvent).toHaveBeenCalledWith("actor-a", "family-a", eventId, {
      ...requestBody,
      thumbnailLink: null,
    });
  });

  it("rejects incomplete replacement payloads before updating", async () => {
    const { participantIds: _participantIds, ...partial } = requestBody;

    const response = await eventTimelineController.updateEvent(
      putRequest(partial),
      "actor-a",
      { params: Promise.resolve({ id: eventId }) },
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error_code: "EVENT_TIMELINE_EVENT_INVALID" });
    expect(updateEvent).not.toHaveBeenCalled();
  });

  it("rejects participant IDs outside the actor tenant", async () => {
    updateEvent.mockResolvedValue({ kind: "participants_invalid" });

    const response = await eventTimelineController.updateEvent(
      putRequest(requestBody),
      "actor-a",
      { params: Promise.resolve({ id: eventId }) },
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error_code: "EVENT_TIMELINE_PARTICIPANTS_INVALID" });
  });

  it("returns the same not-found result for missing and out-of-tenant event IDs", async () => {
    updateEvent.mockResolvedValue({ kind: "not_found" });

    const response = await eventTimelineController.updateEvent(
      putRequest(requestBody),
      "actor-a",
      { params: Promise.resolve({ id: eventId }) },
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({ error_code: "EVENT_TIMELINE_EVENT_NOT_FOUND" });
    expect(updateEvent).toHaveBeenCalledWith("actor-a", "family-a", eventId, {
      ...requestBody,
      thumbnailLink: null,
    });
  });
});
