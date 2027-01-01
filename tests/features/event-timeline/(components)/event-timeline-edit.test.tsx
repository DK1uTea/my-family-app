import userEvent from "@testing-library/user-event";
import { render, screen, waitFor, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";

const mocks = vi.hoisted(() => ({
  canCreate: false,
  canEdit: false,
  query: { page: 1, limit: 10 },
  setQuery: vi.fn(),
  eventsQuery: { data: undefined as unknown, isLoading: false, isError: false },
  participantsQuery: { data: undefined as unknown, isLoading: false, isError: false },
  detailsQuery: { data: undefined as unknown, isLoading: false, isError: false },
  putEvent: vi.fn(),
  successToast: vi.fn(),
  errorToast: vi.fn(),
}));

vi.mock("nuqs", () => ({ parseAsInteger: { withDefault: () => ({}) }, useQueryStates: () => [mocks.query, mocks.setQuery] }));
vi.mock("@/shared/stores/use-user-store", () => ({
  useHasPermission: (key: string) => key === "event-timeline.create" ? mocks.canCreate : mocks.canEdit,
  useDateFormat: () => "DD/MM/YYYY",
}));
vi.mock("@/features/event-timeline/(hooks)/use-event-timeline", async (importOriginal) => ({
  ...await importOriginal<typeof import('@/features/event-timeline/(hooks)/use-event-timeline')>(),
  useEventTimeline: () => mocks.eventsQuery,
  useEventParticipants: () => mocks.participantsQuery,
  useEventDetails: () => mocks.detailsQuery,
}));
vi.mock("@/lib/api", () => ({ apiProxy: { put: mocks.putEvent } }));
vi.mock("sonner", () => ({ toast: { success: mocks.successToast, error: mocks.errorToast } }));

import { EventTimelineMain } from "@/features/event-timeline/(components)/event-timeline-main";

const memberA = { id: "11111111-1111-4111-8111-111111111111", firstName: "An", lastName: "Nguyen", email: "an@example.test" };
const memberB = { id: "33333333-3333-4333-8333-333333333333", firstName: "Binh", lastName: "Nguyen", email: "binh@example.test" };
const albumLinks = ["https://drive.google.com/drive/folders/family-album"];
const event = {
  id: "22222222-2222-4222-8222-222222222222",
  title: "Family trip",
  eventDate: "2026-11-13",
  description: "A weekend together",
  location: "Da Nang",
  thumbnailLink: "https://example.test/cover.jpg",
  participants: [memberA],
  albumLinks,
  createdBy: "creator-a",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-11-13T00:00:00.000Z",
};

function timeline() {
  return <NextIntlClientProvider locale="en" messages={messages}>
    <EventTimelineMain />
  </NextIntlClientProvider>;
}

function renderMain() {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(timeline(), { wrapper });
}

async function openDetails(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByTestId(`event-open-${event.id}`));
  return screen.findByRole("dialog", { name: event.title });
}

describe("EventTimeline event details and edit", () => {
  beforeEach(() => {
    mocks.canCreate = false;
    mocks.canEdit = false;
    mocks.query = { page: 1, limit: 10 };
    mocks.eventsQuery = { data: { items: [event], pagination: { totalPages: 1 } }, isLoading: false, isError: false };
    mocks.participantsQuery = { data: [memberA, memberB], isLoading: false, isError: false };
    mocks.detailsQuery = { data: event, isLoading: false, isError: false };
    vi.clearAllMocks();
  });

  it("uses the participant email when names are missing in the list and details", async () => {
    const unnamed = { ...memberA, firstName: null, lastName: null };
    const updated = { ...event, participants: [unnamed] };
    mocks.eventsQuery = { ...mocks.eventsQuery, data: { items: [updated] } };
    mocks.detailsQuery = { ...mocks.detailsQuery, data: updated };
    const user = userEvent.setup();
    renderMain();

    expect(within(screen.getByRole("listitem")).getByText(unnamed.email)).toBeVisible();
    const details = await openDetails(user);
    expect(within(details).getByText(unnamed.email)).toBeVisible();
  });

  it("keeps dirty edit fields when the same event refetches in the background", async () => {
    mocks.canEdit = true;
    const user = userEvent.setup();
    const { rerender } = renderMain();
    await openDetails(user);
    await user.click(screen.getByTestId("event-edit-button"));
    const title = screen.getByTestId("event-title-input");
    await user.clear(title);
    await user.type(title, "Unsaved title");

    mocks.detailsQuery = { ...mocks.detailsQuery, data: { ...event, title: "Refetched title" } };
    rerender(timeline());

    expect(title).toHaveValue("Unsaved title");
  });

  it("opens read-only event details for a member without edit permission", async () => {
    const user = userEvent.setup();
    renderMain();
    const details = await openDetails(user);

    expect(details).toHaveTextContent(event.description);
    expect(details).toHaveTextContent(event.location);
    expect(details).toHaveTextContent(event.thumbnailLink);
    expect(details).toHaveTextContent(albumLinks[0]);
    expect(screen.queryByTestId("event-edit-button")).not.toBeInTheDocument();
    expect(mocks.putEvent).not.toHaveBeenCalled();
  });

  it("prefills the edit form and replaces participants while preserving album links", async () => {
    mocks.putEvent.mockResolvedValue({ data: { data: { event } } });
    const user = userEvent.setup();
    mocks.canEdit = true;
    renderMain();
    await openDetails(user);
    await user.click(screen.getByTestId("event-edit-button"));

    expect(await screen.findByTestId("event-title-input")).toHaveValue(event.title);
    expect(screen.getByTestId("event-date-input")).toHaveValue(event.eventDate);
    expect(screen.getByTestId(`event-participant-${memberA.id}-checkbox`)).toBeChecked();
    await user.click(screen.getByTestId(`event-participant-${memberA.id}-checkbox`));
    await user.click(screen.getByTestId(`event-participant-${memberB.id}-checkbox`));
    await user.click(screen.getByTestId("event-update-submit-button"));

    await waitFor(() => expect(mocks.putEvent).toHaveBeenCalledOnce());
    expect(mocks.putEvent).toHaveBeenCalledWith(
      `/event-timeline/events/${event.id}`,
      expect.objectContaining({
        title: event.title,
        eventDate: event.eventDate,
        participantIds: [memberB.id],
        thumbnailLink: event.thumbnailLink,
      }),
      { _skipToast: true },
    );
    expect(mocks.putEvent.mock.calls[0]?.[1]).not.toHaveProperty("albumLinks");

    await waitFor(() => expect(screen.queryByTestId("event-update-submit-button")).not.toBeInTheDocument());
    expect(mocks.successToast).toHaveBeenCalledWith(messages.eventTimeline.updated);
  });

  it("keeps the edit form open and reports update failure", async () => {
    mocks.putEvent.mockRejectedValue(new Error("network unavailable"));
    const user = userEvent.setup();
    mocks.canEdit = true;
    renderMain();
    await openDetails(user);
    await user.click(screen.getByTestId("event-edit-button"));
    await user.click(screen.getByTestId("event-update-submit-button"));

    await waitFor(() => expect(mocks.errorToast).toHaveBeenCalledExactlyOnceWith(messages.eventTimeline.updateError));
    expect(screen.getByTestId("event-update-submit-button")).toBeInTheDocument();
  });

  it("shows the localized backend error for an invalid update", async () => {
    window.history.replaceState(null, "", "/en/event-timeline");
    const config = { headers: new AxiosHeaders() };
    mocks.putEvent.mockRejectedValue(new AxiosError("Invalid member", undefined, config, undefined, {
      config, status: 400, statusText: "", headers: {},
      data: { error_code: "EVENT_TIMELINE_PARTICIPANTS_INVALID" },
    }));
    mocks.canEdit = true;
    const user = userEvent.setup();
    renderMain();
    await openDetails(user);
    await user.click(screen.getByTestId("event-edit-button"));
    await user.click(screen.getByTestId("event-update-submit-button"));

    await waitFor(() => expect(mocks.errorToast).toHaveBeenCalledExactlyOnceWith(messages.errors.EVENT_TIMELINE_PARTICIPANTS_INVALID));
    expect(screen.getByTestId("event-update-submit-button")).toBeInTheDocument();
  });

  it("requires at least one participant before submitting an update", async () => {
    const user = userEvent.setup();
    mocks.canEdit = true;
    renderMain();
    await openDetails(user);
    await user.click(screen.getByTestId("event-edit-button"));
    await user.click(screen.getByTestId(`event-participant-${memberA.id}-checkbox`));
    await user.click(screen.getByTestId("event-update-submit-button"));

    expect(await screen.findByText(messages.eventTimeline.participantRequired)).toHaveAttribute("role", "alert");
    expect(mocks.putEvent).not.toHaveBeenCalled();
  });
});
