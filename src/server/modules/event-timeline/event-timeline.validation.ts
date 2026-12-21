import "server-only";

import { z } from "zod";

function secureUrl(allowedHosts?: string[]) {
  return z.string().trim().url().refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && (!allowedHosts || allowedHosts.includes(url.hostname));
    } catch {
      return false;
    }
  });
}

const optionalUrl = (schema: z.ZodType<string>) => z.preprocess(
  (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
  schema.optional(),
);

const timelineEventFields = {
  title: z.string().trim().min(1).max(200),
  eventDate: z.iso.date(),
  description: z.string().trim().max(5000).optional(),
  location: z.string().trim().max(500).optional(),
  participantIds: z.array(z.uuid()).min(1).max(100),
  thumbnailLink: optionalUrl(secureUrl()),
};

export const createTimelineEventSchema = z.object({
  ...timelineEventFields,
  albumLinks: z.array(secureUrl(["drive.google.com", "docs.google.com"])).max(100).optional(),
}).strict();

export const updateTimelineEventSchema = z.object(timelineEventFields).strict();

export type CreateTimelineEventInput = z.infer<typeof createTimelineEventSchema>;
export type UpdateTimelineEventInput = z.infer<typeof updateTimelineEventSchema>;
