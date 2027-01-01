import type { EventParticipant } from '../(hooks)/use-event-timeline'

export function getEventParticipantName(participant: EventParticipant) {
  return [participant.firstName, participant.lastName].filter(Boolean).join(' ') || participant.email
}
