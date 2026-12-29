import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/app/api/_shared/error-response";
import { eventTimelineService } from "@/server/modules/event-timeline";
import {
  createTimelineEventSchema,
  updateTimelineEventSchema,
} from "@/server/modules/event-timeline";

type EventContext = { params: Promise<{ id: string }> };

function parsePositiveInteger(value: string | null, fallback: number): number | null {
  if (value === null) return fallback;
  if (!/^\d+$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

async function tenantForActor(actorId: string): Promise<string | Response> {
  const tenantId = await eventTimelineService.findTenantIdForUser(actorId);
  return tenantId ?? apiError(403, "EVENT_TIMELINE_TENANT_REQUIRED");
}

export const eventTimelineController = {
  async listEvents(req: NextRequest, actorId: string): Promise<Response> {
    const tenantId = await tenantForActor(actorId);
    if (tenantId instanceof Response) return tenantId;
    const page = parsePositiveInteger(req.nextUrl.searchParams.get("page"), 1);
    const limit = parsePositiveInteger(req.nextUrl.searchParams.get("limit"), 10);
    if (page === null || limit === null || limit > 100) {
      return apiError(400, "EVENT_TIMELINE_PAGINATION_INVALID");
    }
    const result = await eventTimelineService.listEvents(tenantId, page, limit);
    const totalPages = Math.ceil(result.total / result.limit);
    return NextResponse.json({
      status: 200,
      message: "OK",
      data: {
        items: result.items,
        pagination: {
          total: result.total,
          limit: result.limit,
          page: result.page,
          totalPages,
          hasNextPage: result.page < totalPages,
          hasPrevPage: result.page > 1,
        },
      },
    });
  },

  async getEvent(
    _req: NextRequest,
    actorId: string,
    context: EventContext,
  ): Promise<Response> {
    const tenantId = await tenantForActor(actorId);
    if (tenantId instanceof Response) return tenantId;
    const { id } = await context.params;
    if (!z.uuid().safeParse(id).success) return apiError(404, "EVENT_TIMELINE_EVENT_NOT_FOUND");
    const event = await eventTimelineService.getEvent(tenantId, id);
    if (!event) return apiError(404, "EVENT_TIMELINE_EVENT_NOT_FOUND");
    return NextResponse.json({ status: 200, message: "OK", data: { event } });
  },

  async updateEvent(
    req: NextRequest,
    actorId: string,
    context: EventContext,
  ): Promise<Response> {
    const { id } = await context.params;
    if (!z.uuid().safeParse(id).success) return apiError(404, "EVENT_TIMELINE_EVENT_NOT_FOUND");
    const parsed = updateTimelineEventSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return apiError(400, "EVENT_TIMELINE_EVENT_INVALID");
    const tenantId = await tenantForActor(actorId);
    if (tenantId instanceof Response) return tenantId;
    const result = await eventTimelineService.updateEvent(actorId, tenantId, id, {
      title: parsed.data.title,
      eventDate: parsed.data.eventDate,
      description: parsed.data.description || null,
      location: parsed.data.location || null,
      participantIds: parsed.data.participantIds,
      thumbnailLink: parsed.data.thumbnailLink ?? null,
    });
    if (result.kind === "not_found") return apiError(404, "EVENT_TIMELINE_EVENT_NOT_FOUND");
    if (result.kind === "participants_invalid") {
      return apiError(400, "EVENT_TIMELINE_PARTICIPANTS_INVALID");
    }
    return NextResponse.json({ status: 200, message: "Updated", data: { event: result.event } });
  },

  async listParticipants(_req: NextRequest, actorId: string): Promise<Response> {
    const tenantId = await tenantForActor(actorId);
    if (tenantId instanceof Response) return tenantId;
    const items = await eventTimelineService.listParticipants(tenantId);
    return NextResponse.json({ status: 200, message: "OK", data: { items } });
  },

  async createEvent(req: NextRequest, actorId: string): Promise<Response> {
    const parsed = createTimelineEventSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return apiError(400, "EVENT_TIMELINE_EVENT_INVALID");
    const tenantId = await tenantForActor(actorId);
    if (tenantId instanceof Response) return tenantId;
    const result = await eventTimelineService.createEvent(actorId, tenantId, {
      title: parsed.data.title,
      eventDate: parsed.data.eventDate,
      description: parsed.data.description || null,
      location: parsed.data.location || null,
      participantIds: parsed.data.participantIds,
      thumbnailLink: parsed.data.thumbnailLink ?? null,
      albumLinks: parsed.data.albumLinks ?? [],
    });
    if (result.kind === "participants_invalid") {
      return apiError(400, "EVENT_TIMELINE_PARTICIPANTS_INVALID");
    }
    return NextResponse.json(
      { status: 201, message: "Created", data: { event: result.event } },
      { status: 201 },
    );
  },
};
