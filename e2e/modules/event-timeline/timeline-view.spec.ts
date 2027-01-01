import { expect, test } from '@playwright/test';
import { resumeSessionAt } from '../../shared/session';
import { EventTimelinePage } from './event-timeline.page';

test('switch timeline view', async ({ page }) => {
  await resumeSessionAt(page, 'eventTimeline');
  const timeline = new EventTimelinePage(page);
  await expect(timeline.viewButton('vertical')).toHaveAttribute('aria-pressed', 'true');
  await timeline.viewButton('horizontal').click();
  await expect(page).toHaveURL(/[?&]view=horizontal(?:&|$)/);
  await expect(timeline.viewButton('horizontal')).toHaveAttribute('aria-pressed', 'true');

  await page.reload();
  await expect(timeline.viewButton('horizontal')).toHaveAttribute('aria-pressed', 'true');
  await timeline.viewButton('vertical').click();
  await expect(page).toHaveURL(/[?&]view=vertical(?:&|$)/);
  await expect(timeline.viewButton('vertical')).toHaveAttribute('aria-pressed', 'true');
});
