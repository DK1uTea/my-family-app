'use client'

import { useTranslations } from 'next-intl'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Empty, EmptyDescription } from '@/shared/components/ui/empty'
import { Label } from '@/shared/components/ui/label'
import { getEventParticipantName } from '../(helpers)/event-participant-name'
import type { EventParticipant } from '../(hooks)/use-event-timeline'

type Props = {
  members?: EventParticipant[]
  loading: boolean
  loadError: boolean
  retrying: boolean
  value: string[]
  disabled: boolean
  error?: string
  onChange: (ids: string[]) => void
  onRetry: () => void
}

export function EventParticipantsField({ members, value, loading, loadError, retrying, disabled, error, onChange, onRetry }: Props) {
  const t = useTranslations('eventTimeline')
  const tError = useTranslations('common.error')
  const rows = Array.isArray(members) ? members : []
  const errorId = 'event-participants-error'

  function toggleMember(id: string, checked: boolean | 'indeterminate') {
    onChange(checked === true ? [...new Set([...value, id])] : value.filter((item) => item !== id))
  }

  return (
    <fieldset aria-describedby={error ? errorId : undefined} className="flex flex-col gap-2">
      <legend className="text-sm font-medium">{t('participants')}<span aria-hidden="true" className="text-destructive"> *</span></legend>
      <p className="text-sm text-muted-foreground">{t('participantsHint')}</p>
      {loading ? <p role="status">{t('loadingParticipants')}</p> : null}
      {loadError ? (
        <div className="space-y-2">
          <p role="alert" className="text-destructive">{t('participantsLoadError')}</p>
          <Button type="button" variant="outline" isLoading={retrying} onClick={onRetry}>{tError('retry')}</Button>
        </div>
      ) : null}
      {!loading && !loadError && rows.length === 0 ? (
        <Empty role="status" className="border"><EmptyDescription>{t('noParticipants')}</EmptyDescription></Empty>
      ) : null}
      {!loading && !loadError && rows.length > 0 ? (
        <div className="flex max-h-48 flex-col gap-2 overflow-y-auto _custom-scroll rounded-lg border p-3">
          {rows.map((member) => {
            const id = `event-participant-${member.id}`
            const name = getEventParticipantName(member)
            return (
              <Label key={member.id} htmlFor={id} className="flex shrink-0 cursor-pointer items-center gap-3 rounded-md p-2">
                <Checkbox
                  id={id}
                  translate="no"
                  data-testid={`event-participant-${member.id}-checkbox`}
                  checked={value.includes(member.id)}
                  disabled={disabled}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                  onCheckedChange={(checked) => toggleMember(member.id, checked)}
                />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate">{name}</span>
                  {name !== member.email ? <span className="truncate text-xs text-muted-foreground">{member.email}</span> : null}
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
