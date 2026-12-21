import { expect, test } from '@playwright/test';

import { resumeSessionAt } from '../../shared/session';
import { EventTimelinePage } from './event-timeline.page';

test('edit event', async ({ page }) => {
  await resumeSessionAt(page, 'eventTimeline');
  const eventTimeline = new EventTimelinePage(page);
  await expect(eventTimeline.heading).toBeVisible();

  const participantsResponse = await page.request.get('/api/event-timeline/participants');
  expect(participantsResponse.ok()).toBe(true);
  const participantsBody = await participantsResponse.json();
  const participants = participantsBody?.data?.items;
  expect(Array.isArray(participants) && participants.length > 0).toBe(true);
  const participantId = participants[0].id as string;

  const initialTitle = `Timeline QA ${crypto.randomUUID()}`;
  const editedTitle = `${initialTitle} updated`;
  await eventTimeline.createEventButton.click();
  await eventTimeline.eventTitleInput().fill(initialTitle);
  await eventTimeline.eventDateInput().fill('2026-11-13');
  await eventTimeline.participantCheckbox(participantId).check();

  const createdResponsePromise = page.waitForResponse((response) =>
    response.url().includes('/api/event-timeline/events') &&
    response.request().method() === 'POST',
  );
  await eventTimeline.submitCreateButton().click();
  const createdResponse = await createdResponsePromise;
  expect(createdResponse.ok()).toBe(true);
  const createdBody = await createdResponse.json();
  const eventId = createdBody?.data?.event?.id as string | undefined;
  expect(eventId).toBeTruthy();

  await expect(eventTimeline.openEvent(eventId!)).toBeVisible();
  await eventTimeline.openEvent(eventId!).click();
  await expect(eventTimeline.eventDetailsTitle).toBeVisible();
  await eventTimeline.editEventButton.click();
  await expect(eventTimeline.eventTitleInput()).toHaveValue(initialTitle);

  await eventTimeline.eventTitleInput().fill(editedTitle);
  await eventTimeline.eventDescriptionInput().fill('Updated through the timeline editor');
  const updatedResponsePromise = page.waitForResponse((response) =>
    response.url().includes(`/api/event-timeline/events/${eventId}`) &&
    response.request().method() === 'PUT',
  );
  await eventTimeline.submitUpdateButton().click();
  const updatedResponse = await updatedResponsePromise;
  expect(updatedResponse.ok()).toBe(true);

  await expect(eventTimeline.openEvent(eventId!)).toHaveText(editedTitle);
});
