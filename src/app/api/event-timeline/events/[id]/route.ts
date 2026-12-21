import { requirePermissions } from "@/app/api/_shared/require-roles";
import { PermissionKey } from "@/server/modules/roles";
import { eventTimelineController } from "../../event-timeline.controller";

export const GET = requirePermissions([PermissionKey.EventTimeline.Read])(
  eventTimelineController.getEvent,
);
export const PUT = requirePermissions([PermissionKey.EventTimeline.Edit])(
  eventTimelineController.updateEvent,
);
