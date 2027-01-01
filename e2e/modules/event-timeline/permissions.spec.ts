import { expect, test } from '@playwright/test';
import { restrictedCredentials, resumeSessionAt } from '../../shared/session';
import { EventTimelinePage } from './event-timeline.page';

const reader = restrictedCredentials();

test('read-only member can view events without creating or editing', async ({ page }) => {
  test.skip(!reader?.visibleModules.includes('eventTimeline'), 'Configure a restricted Event Timeline reader.');
  await resumeSessionAt(page, 'eventTimeline', reader!);
  const timeline = new EventTimelinePage(page);
  await expect(timeline.heading).toBeVisible();

  const profile = await page.request.get('/api/users/me');
  await expect(profile).toBeOK();
  const permissions = (await profile.json()).data?.role?.permissions;
  expect(permissions).toContain('event-timeline.read');
  expect(permissions).not.toContain('*');
  expect(permissions).not.toContain('event-timeline.create');
  expect(permissions).not.toContain('event-timeline.edit');

  const events = await page.request.get('/api/event-timeline/events?page=1&limit=10');
  await expect(events).toBeOK();
  const first = (await events.json()).data?.items?.[0];
  expect(first, 'Seed an event in the restricted reader’s tenant.').toMatchObject({ id: expect.any(String) });

  await expect(timeline.createEventButton).toHaveCount(0);
  await timeline.openEvent(first.id).click();
  await expect(timeline.eventDetailsTitle).toHaveText(first.title);
  await expect(timeline.editEventButton).toHaveCount(0);
});
