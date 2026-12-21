import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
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
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
  successToast: vi.fn(),
  errorToast: vi.fn(),
}));

vi.mock("nuqs", () => ({ parseAsInteger: { withDefault: () => ({}) }, useQueryStates: () => [mocks.query, mocks.setQuery] }));
vi.mock("@/shared/stores/use-user-store", () => ({
  useHasPermission: (key: string) => key === "event-timeline.create" ? mocks.canCreate : mocks.canEdit,
  useDateFormat: () => "DD/MM/YYYY",
}));
vi.mock("@/features/event-timeline/(hooks)/use-event-timeline", () => ({
  useEventTimeline: () => mocks.eventsQuery,
  useEventParticipants: () => mocks.participantsQuery,
  useEventDetails: () => mocks.detailsQuery,
}));
vi.mock("@/features/event-timeline/(hooks)/use-create-event", () => ({
  useCreateEvent: () => ({ isPending: false, mutate: mocks.createMutate }),
}));
vi.mock("@/features/event-timeline/(hooks)/use-update-event", () => ({
  useUpdateEvent: () => ({ isPending: false, mutate: mocks.updateMutate }),
}));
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

function renderMain() {
  return render(<NextIntlClientProvider locale="en" messages={messages}>
    <EventTimelineMain />
  </NextIntlClientProvider>);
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

  it("opens read-only event details for a member without edit permission", async () => {
    const user = userEvent.setup();
    renderMain();
    const details = await openDetails(user);

    expect(details).toHaveTextContent(event.description);
    expect(details).toHaveTextContent(event.location);
    expect(details).toHaveTextContent(event.thumbnailLink);
    expect(details).toHaveTextContent(albumLinks[0]);
    expect(screen.queryByTestId("event-edit-button")).not.toBeInTheDocument();
    expect(mocks.updateMutate).not.toHaveBeenCalled();
  });

  it("prefills the edit form and replaces participants while preserving album links", async () => {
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

    await waitFor(() => expect(mocks.updateMutate).toHaveBeenCalledOnce());
    expect(mocks.updateMutate.mock.calls[0]?.[0]).toEqual({
      id: event.id,
      payload: expect.objectContaining({
        title: event.title,
        eventDate: event.eventDate,
        participantIds: [memberB.id],
        thumbnailLink: event.thumbnailLink,
      }),
    });
    expect(mocks.updateMutate.mock.calls[0]?.[0].payload).not.toHaveProperty("albumLinks");

    const options = mocks.updateMutate.mock.calls[0]?.[1] as { onSuccess?: () => void };
    options.onSuccess?.();
    await waitFor(() => expect(screen.queryByTestId("event-update-submit-button")).not.toBeInTheDocument());
    expect(mocks.successToast).toHaveBeenCalledWith(messages.eventTimeline.updated);
  });

  it("keeps the edit form open and reports update failure", async () => {
    const user = userEvent.setup();
    mocks.canEdit = true;
    renderMain();
    await openDetails(user);
    await user.click(screen.getByTestId("event-edit-button"));
    await user.click(screen.getByTestId("event-update-submit-button"));

    await waitFor(() => expect(mocks.updateMutate).toHaveBeenCalledOnce());
    const options = mocks.updateMutate.mock.calls[0]?.[1] as { onError?: (error: Error) => void };
    options.onError?.(new Error("network unavailable"));

    expect(screen.getByTestId("event-update-submit-button")).toBeInTheDocument();
    expect(mocks.errorToast).toHaveBeenCalledWith(messages.eventTimeline.updateError);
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
    expect(mocks.updateMutate).not.toHaveBeenCalled();
  });
});
