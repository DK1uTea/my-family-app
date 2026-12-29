import userEvent from "@testing-library/user-event";
import { render, screen, waitFor, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";

const mocks = vi.hoisted(() => ({
  canCreate: true,
  query: { page: 1, limit: 10 },
  setQuery: vi.fn(),
  eventsQuery: { data: undefined as unknown, isLoading: false, isError: false },
  participantsQuery: { data: undefined as unknown, isLoading: false, isError: false },
  detailsQuery: { data: undefined as unknown, isLoading: false, isError: false },
  mutate: vi.fn(),
  updateMutate: vi.fn(),
  successToast: vi.fn(),
  errorToast: vi.fn(),
}));

vi.mock("nuqs", () => ({
  parseAsInteger: { withDefault: () => ({}) },
  useQueryStates: () => [mocks.query, mocks.setQuery],
}));
vi.mock("@/shared/stores/use-user-store", () => ({
  useHasPermission: () => mocks.canCreate,
  useDateFormat: () => "DD/MM/YYYY",
}));
vi.mock("@/features/event-timeline/(hooks)/use-event-timeline", () => ({
  useEventTimeline: () => mocks.eventsQuery,
  useEventParticipants: () => mocks.participantsQuery,
  useEventDetails: () => mocks.detailsQuery,
}));
vi.mock("@/features/event-timeline/(hooks)/use-create-event", () => ({
  useCreateEvent: () => ({ isPending: false, mutate: mocks.mutate }),
}));
vi.mock("@/features/event-timeline/(hooks)/use-update-event", () => ({
  useUpdateEvent: () => ({ isPending: false, mutate: mocks.updateMutate }),
}));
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

function renderMain() {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <EventTimelineMain />
    </NextIntlClientProvider>,
  );
}

function openSheet(user: ReturnType<typeof userEvent.setup>) {
  return user.click(screen.getByTestId("event-create-button"));
}

describe("EventTimelineMain", () => {
  beforeEach(() => {
    mocks.canCreate = true;
    mocks.query = { page: 1, limit: 10 };
    mocks.eventsQuery = { data: undefined, isLoading: false, isError: false };
    mocks.participantsQuery = { data: [participant], isLoading: false, isError: false };
    mocks.detailsQuery = { data: undefined, isLoading: false, isError: false };
    vi.clearAllMocks();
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
    expect(mocks.mutate).not.toHaveBeenCalled();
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
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it("submits event metadata and closes the Sheet after successful creation", async () => {
    const user = userEvent.setup();
    renderMain();
    await openSheet(user);
    await user.type(screen.getByTestId("event-title-input"), " Family trip ");
    await user.type(screen.getByTestId("event-date-input"), "2026-11-13");
    await user.type(screen.getByLabelText(messages.eventTimeline.location), " Da Nang ");
    await user.click(screen.getByTestId(`event-participant-${participant.id}-checkbox`));
    await user.click(screen.getByTestId("event-submit-button"));

    await waitFor(() => expect(mocks.mutate).toHaveBeenCalledOnce());
    expect(mocks.mutate.mock.calls[0]?.[0]).toMatchObject({
      title: "Family trip",
      eventDate: "2026-11-13",
      location: "Da Nang",
      participantIds: [participant.id],
      albumLinks: [],
    });
    const options = mocks.mutate.mock.calls[0]?.[1] as { onSuccess?: () => void };
    options.onSuccess?.();

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(mocks.successToast).toHaveBeenCalledWith(messages.eventTimeline.created);
  });

  it("keeps the Sheet open and shows actionable feedback when creation fails", async () => {
    const user = userEvent.setup();
    renderMain();
    await openSheet(user);
    await user.type(screen.getByTestId("event-title-input"), "Family trip");
    await user.type(screen.getByTestId("event-date-input"), "2026-11-13");
    await user.click(screen.getByTestId(`event-participant-${participant.id}-checkbox`));
    await user.click(screen.getByTestId("event-submit-button"));

    await waitFor(() => expect(mocks.mutate).toHaveBeenCalledOnce());
    const options = mocks.mutate.mock.calls[0]?.[1] as {
      onError?: (error: Error) => void;
    };
    options.onError?.(new Error("network unavailable"));

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(mocks.errorToast).toHaveBeenCalledWith(expect.any(String));
  });
});
