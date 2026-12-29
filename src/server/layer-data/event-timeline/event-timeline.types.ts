import "server-only";

export type TimelineParticipantRecord = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
};

export type TimelineEventRecord = {
  id: string;
  title: string;
  eventDate: string;
  description: string | null;
  location: string | null;
  thumbnailLink: string | null;
  participants: TimelineParticipantRecord[];
  albumLinks: string[];
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
};

export type TimelineEventList = {
  items: TimelineEventRecord[];
  total: number;
  page: number;
  limit: number;
};

export type TimelineEventCreate = {
  title: string;
  eventDate: string;
  description: string | null;
  location: string | null;
  participantIds: string[];
  thumbnailLink: string | null;
  albumLinks: string[];
};

export type TimelineEventUpdate = Omit<TimelineEventCreate, "albumLinks">;

export type CreateTimelineEventResult =
  | { kind: "created"; event: TimelineEventRecord }
  | { kind: "participants_invalid" };

export type UpdateTimelineEventResult =
  | { kind: "updated"; event: TimelineEventRecord }
  | { kind: "not_found" }
  | { kind: "participants_invalid" };
