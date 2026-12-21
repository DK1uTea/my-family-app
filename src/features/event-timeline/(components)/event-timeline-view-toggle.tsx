'use client'

import { Columns2, Rows2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/shared/components/ui/button'
import { timelineViews, type TimelineView } from '../(helpers)/timeline-views'

type Props = {
  view: TimelineView
  onChange: (view: TimelineView) => void
}

const viewIcons = { vertical: Rows2, horizontal: Columns2 }

export function EventTimelineViewToggle({ view, onChange }: Props) {
  const t = useTranslations('eventTimeline')

  return (
    <div role="group" aria-label={t('viewMode')} className="inline-flex gap-1 rounded-xl border bg-card p-1">
      {timelineViews.map((mode) => {
        const Icon = viewIcons[mode]
        return (
          <Button
            key={mode}
            type="button"
            variant={view === mode ? 'secondary' : 'ghost'}
            size="lg"
            aria-pressed={view === mode}
            data-testid={`event-timeline-view-${mode}`}
            className="min-h-11 motion-reduce:transform-none motion-reduce:transition-none"
            onClick={() => onChange(mode)}
          >
            <Icon aria-hidden="true" />
            {t(mode)}
          </Button>
        )
      })}
    </div>
  )
}
