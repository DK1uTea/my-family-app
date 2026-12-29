import { beforeEach, describe, expect, it, vi } from "vitest";
import { timelineEventParticipants } from "@/server/drizzle/schema";

const { transaction } = vi.hoisted(() => ({ transaction: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/server/third-party/drizzle/client", () => ({ db: { transaction } }));

import { updateTimelineEvent } from "@/server/layer-data/event-timeline/event-timeline.update";

const eventId = "22222222-2222-4222-8222-222222222222";
const memberB = {
  id: "33333333-3333-4333-8333-333333333333",
  firstName: "Binh",
  lastName: "Nguyen",
  email: "binh@example.test",
};
const albumLinks = ["https://drive.google.com/drive/folders/family-album"];
const updatedRow = {
  id: eventId,
  title: "Updated family trip",
  eventDate: "2026-11-14",
  description: "Updated story",
  location: "Da Nang",
  thumbnailLink: null,
  tenantId: "family-a",
  createdBy: "creator-a",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-11-14T00:00:00.000Z"),
};

function queryBuilder(rows: unknown[]) {
  let resultRows = rows;
  const builder = {
    from: vi.fn(() => builder),
    where: vi.fn(() => builder),
    limit: vi.fn(async () => resultRows),
    orderBy: vi.fn(async () => resultRows),
    setRows: (nextRows: unknown[]) => { resultRows = nextRows; },
    then: (resolve: (result: unknown[]) => unknown) => Promise.resolve(resultRows).then(resolve),
  };
  return builder;
}

function createTransaction() {
  const eventLookup = queryBuilder([{ id: eventId }]);
  const participantLookup = queryBuilder([memberB]);
  const albumLookup = queryBuilder(albumLinks.map((url) => ({ url })));
  const update = {
    set: vi.fn(() => update),
    where: vi.fn(() => update),
    returning: vi.fn(async () => [updatedRow]),
  };
  const deletion = { where: vi.fn(async () => undefined) };
  const insert = { values: vi.fn(async () => undefined) };
  const tx = {
    select: vi.fn()
      .mockReturnValueOnce(eventLookup)
      .mockReturnValueOnce(participantLookup)
      .mockReturnValueOnce(albumLookup),
    update: vi.fn(() => update),
    delete: vi.fn(() => deletion),
    insert: vi.fn(() => insert),
  };
  return { tx, eventLookup, participantLookup, albumLookup, update, deletion, insert };
}

describe("updateTimelineEvent repository transaction", () => {
  beforeEach(() => vi.clearAllMocks());

  it("replaces metadata and participants while retaining existing album links", async () => {
    const context = createTransaction();
    transaction.mockImplementation((work: (tx: unknown) => unknown) => work(context.tx));

    const result = await updateTimelineEvent("family-a", eventId, {
      title: updatedRow.title,
      eventDate: updatedRow.eventDate,
      description: updatedRow.description,
      location: updatedRow.location,
      participantIds: [memberB.id],
      thumbnailLink: null,
    });

    expect(result).toMatchObject({
      kind: "updated",
      event: { title: updatedRow.title, participants: [memberB], albumLinks },
    });
    expect(context.update.set).toHaveBeenCalledWith(expect.objectContaining({
      title: updatedRow.title,
      eventDate: updatedRow.eventDate,
      thumbnailLink: null,
      updatedAt: expect.any(Date),
    }));
    expect(context.tx.delete).toHaveBeenCalledWith(timelineEventParticipants);
    expect(context.insert.values).toHaveBeenCalledWith([{ eventId, userId: memberB.id }]);
    expect(context.tx.select).toHaveBeenCalledTimes(3);
    expect(context.eventLookup.limit).toHaveBeenCalledWith(1);
    expect(transaction).toHaveBeenCalledOnce();
  });

  it("does not write when a replacement participant is outside the event tenant", async () => {
    const context = createTransaction();
    context.participantLookup.setRows([]);
    transaction.mockImplementation((work: (tx: unknown) => unknown) => work(context.tx));

    const result = await updateTimelineEvent("family-a", eventId, {
      title: updatedRow.title,
      eventDate: updatedRow.eventDate,
      description: updatedRow.description,
      location: updatedRow.location,
      participantIds: [memberB.id],
      thumbnailLink: null,
    });

    expect(result).toEqual({ kind: "participants_invalid" });
    expect(context.tx.update).not.toHaveBeenCalled();
    expect(context.tx.delete).not.toHaveBeenCalled();
    expect(context.tx.insert).not.toHaveBeenCalled();
  });

  it("does not write when the event is missing from the actor tenant", async () => {
    const context = createTransaction();
    context.eventLookup.setRows([]);
    transaction.mockImplementation((work: (tx: unknown) => unknown) => work(context.tx));

    const result = await updateTimelineEvent("family-b", eventId, {
      title: updatedRow.title,
      eventDate: updatedRow.eventDate,
      description: updatedRow.description,
      location: updatedRow.location,
      participantIds: [memberB.id],
      thumbnailLink: null,
    });

    expect(result).toEqual({ kind: "not_found" });
    expect(context.tx.update).not.toHaveBeenCalled();
    expect(context.tx.delete).not.toHaveBeenCalled();
    expect(context.tx.insert).not.toHaveBeenCalled();
  });
});
