import { z } from 'zod'

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

function isDriveUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && ['drive.google.com', 'docs.google.com'].includes(url.hostname)
  } catch {
    return false
  }
}

export const eventFormSchema = z.object({
  title: z.string().trim().min(1, 'eventTitleRequired').max(200, 'eventTitleInvalid'),
  eventDate: z.string().min(1, 'eventDateRequired').refine(
    (value) => value === '' || z.iso.date().safeParse(value).success,
    'eventDateInvalid',
  ),
  description: z.string().trim().max(5000, 'descriptionInvalid'),
  location: z.string().trim().max(500, 'locationInvalid'),
  participantIds: z.array(z.uuid()).min(1, 'participantRequired'),
  thumbnailLink: z.string().trim().refine(
    (value) => value === '' || isHttpsUrl(value),
    'thumbnailLinkInvalid',
  ),
  albumLinksText: z.string().superRefine((value, context) => {
    const links = value.split(/\r?\n/).map((link) => link.trim()).filter(Boolean)
    if (links.length > 100 || links.some((link) => !isDriveUrl(link))) {
      context.addIssue({ code: 'custom', message: 'albumLinksInvalid' })
    }
  }),
})

export type EventFormValues = z.infer<typeof eventFormSchema>
