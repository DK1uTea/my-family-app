import userEvent from "@testing-library/user-event";
import { render, screen, waitFor, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AxiosError, AxiosHeaders } from "axios";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";

const mocks = vi.hoisted(() => ({
  canCreate: true,
  eventsQuery: { data: undefined as unknown, isLoading: false, isError: false },
  participantsQuery: { data: undefined as unknown, isLoading: false, isError: false },
  detailsQuery: { data: undefined as unknown, isLoading: false, isError: false },
  postEvent: vi.fn(),
  successToast: vi.fn(),
  errorToast: vi.fn(),
  retryParticipants: vi.fn(),
}));

vi.mock("@/shared/stores/use-user-store", () => ({
  useHasPermission: () => mocks.canCreate,
  useDateFormat: () => "DD/MM/YYYY",
}));
vi.mock("@/features/event-timeline/(hooks)/use-event-timeline", async (importOriginal) => ({
  ...await importOriginal<typeof import('@/features/event-timeline/(hooks)/use-event-timeline')>(),
  useEventTimeline: () => mocks.eventsQuery,
  useEventParticipants: () => ({ ...mocks.participantsQuery, refetch: mocks.retryParticipants }),
  useEventDetails: () => mocks.detailsQuery,
}));
vi.mock("@/lib/api", () => ({ apiProxy: { post: mocks.postEvent } }));
vi.mock("sonner", () => ({
  toast: { success: mocks.successToast, error: mocks.errorToast },
}));

import { EventTimelineMain } from "@/features/event-timeline/(components)/event-timeline-main";

const participant = {
  id: "11111111-1111-4111-8111-111111111111",
  firstName: "An",
  lastName: "Nguyen",
  email: "an@example.test",
};

const event = {
  id: "22222222-2222-4222-8222-222222222222",
  title: "Family trip",
  eventDate: "2026-11-13",
  description: "A weekend together",
  location: "Da Nang",
  thumbnailLink: null,
  participants: [participant],
  albumLinks: [],
  createdBy: "actor-a",
  createdAt: "2026-11-13T00:00:00.000Z",
  updatedAt: "2026-11-13T00:00:00.000Z",
};

function renderMain(searchParams = "", onUrlUpdate = vi.fn()) {
  const client = new QueryClient();
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <QueryClientProvider client={client}>
        <NuqsTestingAdapter searchParams={searchParams} onUrlUpdate={onUrlUpdate}>
          <EventTimelineMain />
        </NuqsTestingAdapter>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

function openSheet(user: ReturnType<typeof userEvent.setup>) {
  return user.click(screen.getByTestId("event-create-button"));
}

describe("EventTimelineMain", () => {
  beforeEach(() => {
    mocks.canCreate = true;
    mocks.eventsQuery = { data: undefined, isLoading: false, isError: false };
    mocks.participantsQuery = { data: [participant], isLoading: false, isError: false };
    mocks.detailsQuery = { data: undefined, isLoading: false, isError: false };
    vi.clearAllMocks();
  });

  it("restores the view from the URL and updates it without changing the page", async () => {
    const matchMedia = window.matchMedia;
    vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
      ...matchMedia(query), matches: query === "(prefers-reduced-motion: reduce)",
    }));
    mocks.eventsQuery = { data: { items: [event] }, isLoading: false, isError: false };
    const user = userEvent.setup();
    const onUrlUpdate = vi.fn();
    renderMain("?view=horizontal&page=2", onUrlUpdate);

    const list = screen.getByTestId("event-timeline-list");
    expect(list).toHaveAttribute("data-view", "horizontal");
    await user.click(screen.getByTestId("event-timeline-view-vertical"));
    expect(list).toHaveAttribute("data-view", "vertical");
    await waitFor(() => expect(onUrlUpdate.mock.lastCall?.[0].searchParams.get("view")).toBe("vertical"));
    expect(onUrlUpdate.mock.lastCall?.[0].searchParams.get("page")).toBe("2");
  });

  it("lets the user retry after the family members fail to load", async () => {
    mocks.participantsQuery = { data: undefined, isLoading: false, isError: true };
    const user = userEvent.setup();
    renderMain();
    await openSheet(user);

    expect(screen.getByRole("alert")).toHaveTextContent(messages.eventTimeline.participantsLoadError);
    expect(screen.getByTestId("event-submit-button")).toBeDisabled();
    await user.click(screen.getByRole("button", { name: messages.common.error.retry }));
    expect(mocks.retryParticipants).toHaveBeenCalledOnce();
  });

  it("announces loading and marks the timeline content as busy", () => {
    mocks.eventsQuery = { data: undefined, isLoading: true, isError: false };
    renderMain();

    const timeline = screen.getByRole("region", { name: messages.eventTimeline.title });
    expect(within(timeline).getByRole("status")).toHaveTextContent(messages.eventTimeline.loading);
    expect(timeline.querySelector("[aria-busy]")).toHaveAttribute("aria-busy", "true");
    expect(within(timeline).queryByText(messages.eventTimeline.emptyTitle)).not.toBeInTheDocument();
  });

  it("shows the empty state without a create action for a read-only member", () => {
    mocks.canCreate = false;
    mocks.eventsQuery = { data: { items: [], pagination: { totalPages: 0 } }, isLoading: false, isError: false };
    renderMain();

    expect(screen.getByRole("heading", { name: messages.eventTimeline.emptyTitle })).toBeInTheDocument();
    expect(screen.queryByTestId("event-create-button")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: messages.eventTimeline.createEvent })).not.toBeInTheDocument();
  });

  it("renders the event summary in a timeline milestone", () => {
    mocks.eventsQuery = { data: { items: [event], pagination: { totalPages: 1 } }, isLoading: false, isError: false };
    renderMain();

    const timeline = screen.getByRole("region", { name: messages.eventTimeline.title });
    const milestone = within(within(timeline).getByRole("list")).getByRole("listitem");
    expect(milestone).toHaveTextContent(event.title);
    expect(milestone).toHaveTextContent("An Nguyen");
    expect(milestone).toHaveTextContent(event.description);
  });

  it("opens an accessible Sheet with labeled event fields and family participants", async () => {
    const user = userEvent.setup();
    renderMain();
    await openSheet(user);

    expect(await screen.findByRole("dialog")).toHaveAccessibleName(messages.eventTimeline.createTitle);
    expect(screen.getByLabelText(messages.eventTimeline.eventTitle, { exact: false })).toBeInTheDocument();
    expect(screen.getByLabelText(messages.eventTimeline.eventDate, { exact: false })).toBeInTheDocument();
    expect(screen.getByLabelText(messages.eventTimeline.descriptionField, { exact: false })).toBeInTheDocument();
    expect(screen.getByLabelText(messages.eventTimeline.location, { exact: false })).toBeInTheDocument();
    expect(screen.getByTestId(`event-participant-${participant.id}-checkbox`)).toHaveAccessibleName(/An Nguyen/);
    expect(screen.getByLabelText(messages.eventTimeline.thumbnailLink, { exact: false })).toBeInTheDocument();
    expect(screen.getByLabelText(messages.eventTimeline.albumLinks, { exact: false })).toBeInTheDocument();
  });

  it("announces required-field validation and does not submit an invalid form", async () => {
    const user = userEvent.setup();
    renderMain();
    await openSheet(user);
    await user.click(screen.getByTestId("event-submit-button"));

    expect(await screen.findByText(messages.eventTimeline.eventTitleRequired)).toHaveAttribute("role", "alert");
    expect(screen.getByTestId("event-title-input")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByTestId("event-date-input")).toHaveAttribute("aria-invalid", "true");
    expect(mocks.postEvent).not.toHaveBeenCalled();
  });

  it("validates HTTPS thumbnail and Google Drive album URLs before submitting", async () => {
    const user = userEvent.setup();
    renderMain();
    await openSheet(user);
    await user.type(screen.getByTestId("event-title-input"), "Family trip");
    await user.type(screen.getByTestId("event-date-input"), "2026-11-13");
    await user.click(screen.getByTestId(`event-participant-${participant.id}-checkbox`));
    await user.type(screen.getByLabelText(messages.eventTimeline.thumbnailLink), "http://example.test/photo.jpg");
    await user.type(screen.getByLabelText(messages.eventTimeline.albumLinks), "https://example.test/album");
    await user.click(screen.getByTestId("event-submit-button"));

    expect(await screen.findByText(messages.eventTimeline.thumbnailLinkInvalid)).toHaveAttribute("role", "alert");
    expect(screen.getByText(messages.eventTimeline.albumLinksInvalid)).toHaveAttribute("role", "alert");
    expect(screen.getByLabelText(messages.eventTimeline.albumLinks)).toHaveAccessibleDescription(
      `${messages.eventTimeline.albumLinksHint} ${messages.eventTimeline.albumLinksInvalid}`,
    );
    expect(mocks.postEvent).not.toHaveBeenCalled();
  });

  it("submits event metadata and closes the Sheet after successful creation", async () => {
    mocks.postEvent.mockResolvedValue({ data: { data: { event } } });
    const user = userEvent.setup();
    renderMain();
    await openSheet(user);
    await user.type(screen.getByTestId("event-title-input"), " Family trip ");
    await user.type(screen.getByTestId("event-date-input"), "2026-11-13");
    await user.type(screen.getByLabelText(messages.eventTimeline.location), " Da Nang ");
    await user.click(screen.getByTestId(`event-participant-${participant.id}-checkbox`));
    await user.click(screen.getByTestId("event-submit-button"));

    await waitFor(() => expect(mocks.postEvent).toHaveBeenCalledOnce());
    expect(mocks.postEvent.mock.calls[0]?.[1]).toMatchObject({
      title: "Family trip",
      eventDate: "2026-11-13",
      location: "Da Nang",
      participantIds: [participant.id],
      albumLinks: [],
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(mocks.successToast).toHaveBeenCalledWith(messages.eventTimeline.created);
  });

  it.each([
    ["EVENT_TIMELINE_PARTICIPANTS_INVALID", messages.errors.EVENT_TIMELINE_PARTICIPANTS_INVALID],
    ["UNMAPPED_ERROR", messages.eventTimeline.createError],
  ])("reports create failure %s and keeps the Sheet open", async (errorCode, expectedToast) => {
    window.history.replaceState(null, "", "/en/event-timeline");
    const config = { headers: new AxiosHeaders() };
    mocks.postEvent.mockRejectedValue(new AxiosError("Invalid input", undefined, config, undefined, {
      config, status: 400, statusText: "", headers: {}, data: { error_code: errorCode },
    }));
    const user = userEvent.setup();
    renderMain();
    await openSheet(user);
    await user.type(screen.getByTestId("event-title-input"), "Family trip");
    await user.type(screen.getByTestId("event-date-input"), "2026-11-13");
    await user.click(screen.getByTestId(`event-participant-${participant.id}-checkbox`));
    await user.click(screen.getByTestId("event-submit-button"));

    await waitFor(() => expect(mocks.errorToast).toHaveBeenCalledExactlyOnceWith(expectedToast));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });
});
