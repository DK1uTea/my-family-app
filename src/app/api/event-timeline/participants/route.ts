import { requirePermissions } from "@/app/api/_shared/require-roles";
import { PermissionKey } from "@/server/modules/roles";
import { eventTimelineController } from "../event-timeline.controller";

export const GET = requirePermissions([PermissionKey.EventTimeline.Read])(
  eventTimelineController.listParticipants,
);
