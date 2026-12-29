'use client'

import { useTranslations } from 'next-intl'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Label } from '@/shared/components/ui/label'
import type { EventParticipant } from '../(hooks)/use-event-timeline'

type Props = {
  members?: EventParticipant[]
  loading: boolean
  loadError: boolean
  value: string[]
  disabled: boolean
  error?: string
  onChange: (ids: string[]) => void
}

export function EventParticipantsField({ members, value, loading, loadError, disabled, error, onChange }: Props) {
  const t = useTranslations('eventTimeline')
  const rows = Array.isArray(members) ? members : []
  const errorId = 'event-participants-error'

  function toggleMember(id: string, checked: boolean | 'indeterminate') {
    onChange(checked ? [...new Set([...value, id])] : value.filter((item) => item !== id))
  }

  return (
    <fieldset aria-describedby={error ? errorId : undefined} className="flex flex-col gap-2">
      <legend className="text-sm font-medium">{t('participants')}<span aria-hidden="true" className="text-destructive"> *</span></legend>
      <p className="text-sm text-muted-foreground">{t('participantsHint')}</p>
      {loading ? <p role="status">{t('loadingParticipants')}</p> : null}
      {loadError ? <p role="alert" className="text-destructive">{t('participantsLoadError')}</p> : null}
      {!loading && !loadError && rows.length === 0 ? <p role="status">{t('noParticipants')}</p> : null}
      {!loading && !loadError && rows.length > 0 ? (
        <div className="flex max-h-48 flex-col gap-2 overflow-y-auto rounded-lg border p-3">
          {rows.map((member) => {
            const id = `event-participant-${member.id}`
            const name = [member.firstName, member.lastName].filter(Boolean).join(' ') || member.email
            return (
              <Label key={member.id} htmlFor={id} className="flex cursor-pointer items-center gap-3 rounded-md p-2">
                <Checkbox
                  id={id}
                  data-testid={`event-participant-${member.id}-checkbox`}
                  checked={value.includes(member.id)}
                  disabled={disabled}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                  onCheckedChange={(checked) => toggleMember(member.id, checked)}
                />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate">{name}</span>
                  <span className="truncate text-xs text-muted-foreground">{member.email}</span>
                </span>
              </Label>
            )
          })}
        </div>
      ) : null}
      {error ? <p id={errorId} role="alert" className="text-xs text-destructive">{error}</p> : null}
    </fieldset>
  )
}
