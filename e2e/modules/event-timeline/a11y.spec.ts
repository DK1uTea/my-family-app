import { expect, test } from '@playwright/test';
import { scanA11y } from '../../shared/a11y';
import { watchConsole } from '../../shared/console';
import { resumeSessionAt } from '../../shared/session';
import { EventTimelinePage } from './event-timeline.page';

test('event timeline accessibility', async ({ page }) => {
  const consoleWatch = watchConsole(page);
  await resumeSessionAt(page, 'eventTimeline');
  const timeline = new EventTimelinePage(page);
  await expect(timeline.heading).toBeVisible();
  expect((await scanA11y(page)).violations).toEqual([]);

  await timeline.createEventButton.click();
  await expect(timeline.eventTitleInput()).toBeVisible();
  await expect(timeline.submitCreateButton()).toBeEnabled();
  expect((await scanA11y(page)).violations).toEqual([]);

  await timeline.submitCreateButton().click();
  await expect(timeline.eventTitleInput()).toHaveAttribute('aria-invalid', 'true');
  expect((await scanA11y(page)).violations).toEqual([]);
  await consoleWatch.assertClean();
});
