import { expect, test } from '@playwright/test';
import { resumeSessionAt } from '../../shared/session';
import { EventTimelinePage } from './event-timeline.page';

test('create event', async ({ page }) => {
  await resumeSessionAt(page, 'eventTimeline');
  const timeline = new EventTimelinePage(page);
  await expect(timeline.heading).toBeVisible();

  const membersResponse = await page.request.get('/api/event-timeline/participants');
  await expect(membersResponse).toBeOK();
  const { data } = await membersResponse.json();
  expect(Array.isArray(data?.items) && data.items.length > 0).toBe(true);

  await timeline.createEventButton.click();
  await timeline.submitCreateButton().click();
  await expect(timeline.eventTitleInput()).toHaveAttribute('aria-invalid', 'true');
  await expect(timeline.eventDateInput()).toHaveAttribute('aria-invalid', 'true');

  const title = `Timeline QA ${crypto.randomUUID()}`;
  await timeline.eventTitleInput().fill(title);
  await timeline.eventDateInput().fill('2026-11-14');
  await timeline.participantCheckbox(data.items[0].id).check();
  const posted = page.waitForResponse((response) =>
    new URL(response.url()).pathname === '/api/event-timeline/events' &&
    response.request().method() === 'POST',
  );
  await timeline.submitCreateButton().click();
  const response = await posted;
  expect(response.ok()).toBe(true);
  const created = (await response.json()).data?.event;
  expect(created).toMatchObject({ id: expect.any(String), title });
  await expect(timeline.eventTitleInput()).toBeHidden();
  await expect(timeline.openEvent(created.id)).toHaveText(title);
});
