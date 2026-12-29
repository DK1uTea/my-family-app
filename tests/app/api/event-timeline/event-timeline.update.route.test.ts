import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { canAccessAnyPermission, requireAuthenticated, updateEvent } = vi.hoisted(() => ({
  canAccessAnyPermission: vi.fn(),
  requireAuthenticated: vi.fn(),
  updateEvent: vi.fn(),
}));

vi.mock("@/app/api/_shared/require-authenticated", () => ({ requireAuthenticated }));
vi.mock("@/server/modules/roles", () => ({
  PermissionKey: { EventTimeline: { Read: "event-timeline.read", Edit: "event-timeline.edit" } },
  rolesService: { canAccessAnyPermission, hasAnyRole: vi.fn() },
}));
vi.mock("@/app/api/event-timeline/event-timeline.controller", () => ({
  eventTimelineController: { getEvent: vi.fn(), updateEvent },
}));

import { PUT } from "@/app/api/event-timeline/events/[id]/route";

describe("PUT /api/event-timeline/events/{id} permission", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireAuthenticated.mockResolvedValue({ userId: "editor-a" });
  });

  it("requires event-timeline.edit before calling the update controller", async () => {
    canAccessAnyPermission.mockResolvedValue(false);

    const response = await PUT(
      new NextRequest("http://localhost/api/event-timeline/events/22222222-2222-4222-8222-222222222222", { method: "PUT" }),
      { params: Promise.resolve({ id: "22222222-2222-4222-8222-222222222222" }) },
    );

    expect(response.status).toBe(403);
    expect(canAccessAnyPermission).toHaveBeenCalledWith("editor-a", ["event-timeline.edit"]);
    expect(updateEvent).not.toHaveBeenCalled();
  });

  it("delegates the update after the edit permission check succeeds", async () => {
    canAccessAnyPermission.mockResolvedValue(true);
    const expected = NextResponse.json({ status: 200 });
    updateEvent.mockResolvedValue(expected);
    const request = new NextRequest(
      "http://localhost/api/event-timeline/events/22222222-2222-4222-8222-222222222222",
      { method: "PUT" },
    );
    const context = { params: Promise.resolve({ id: "22222222-2222-4222-8222-222222222222" }) };

    const response = await PUT(request, context);

    expect(response).toBe(expected);
    expect(updateEvent).toHaveBeenCalledWith(request, "editor-a", context);
  });
});
