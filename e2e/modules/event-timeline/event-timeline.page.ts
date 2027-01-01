import type { Page } from '@playwright/test';

export class EventTimelinePage {
  constructor(private readonly page: Page) {}

  get heading() {
    return this.page.getByTestId('event-timeline-heading');
  }

  get dashboardSidebarLink() {
    return this.page.getByTestId('sidebar-dashboards');
  }

  get eventTimelineSidebarLink() {
    return this.page.getByTestId('sidebar-event-timeline');
  }

  get settingsSidebarLink() {
    return this.page.getByTestId('sidebar-settings');
  }

  get createEventButton() {
    return this.page.getByTestId('event-create-button');
  }

  viewButton(view: 'vertical' | 'horizontal') {
    return this.page.getByTestId(`event-timeline-view-${view}`);
  }

  eventTitleInput() {
    return this.page.getByTestId('event-title-input');
  }

  eventDateInput() {
    return this.page.getByTestId('event-date-input');
  }

  eventDescriptionInput() {
    return this.page.getByTestId('event-description-input');
  }

  participantCheckbox(id: string) {
    return this.page.getByTestId(`event-participant-${id}-checkbox`);
  }

  submitCreateButton() {
    return this.page.getByTestId('event-submit-button');
  }

  submitUpdateButton() {
    return this.page.getByTestId('event-update-submit-button');
  }

  openEvent(id: string) {
    return this.page.getByTestId(`event-open-${id}`);
  }

  get editEventButton() {
    return this.page.getByTestId('event-edit-button');
  }

  get eventDetailsTitle() {
    return this.page.getByTestId('event-details-title');
  }

  async openDirectly() {
    await this.page.goto('/vi/event-timeline');
  }
}
