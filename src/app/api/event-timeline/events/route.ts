import { requirePermissions } from "@/app/api/_shared/require-roles";
import { PermissionKey } from "@/server/modules/roles";
import { eventTimelineController } from "../event-timeline.controller";

export const GET = requirePermissions([PermissionKey.EventTimeline.Read])(
  eventTimelineController.listEvents,
);
export const POST = requirePermissions([PermissionKey.EventTimeline.Create])(
  eventTimelineController.createEvent,
);
