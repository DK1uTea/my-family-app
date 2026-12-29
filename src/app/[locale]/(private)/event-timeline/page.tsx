import { EventTimelineMain } from '@/features/event-timeline/(components)/event-timeline-main';
import { RouteGuard } from '@/shared/components/common/route-guard';
import { PermissionKey } from '@/shared/constants/permissions';

export default function EventTimelinePage() {
  return (
    <RouteGuard requiredKeys={PermissionKey.EventTimeline.Read}>
      <EventTimelineMain />
    </RouteGuard>
  );
}
