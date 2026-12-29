'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { useAnimate } from 'motion/react-mini'
import { cn } from '@/lib/utils'
import type { TimelineView } from '../(helpers)/timeline-views'
import styles from './event-timeline-list.module.css'

type Props = {
  view: TimelineView
  loading?: boolean
  children: ReactNode
}

export function EventTimelineTrack({ view, loading = false, children }: Props) {
  const [scope, animate] = useAnimate<HTMLOListElement>()
  const previousView = useRef(view)

  useEffect(() => {
    const changedView = previousView.current !== view
    previousView.current = view
    const track = scope.current
    if (!changedView || loading || !track) return

    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (motionPreference.matches) return
    const transition = animate(track, { opacity: [0.82, 1] }, { duration: 0.18, ease: 'easeOut' })

    function onMotionPreferenceChange(event: MediaQueryListEvent) {
      if (event.matches) transition.cancel()
    }

    motionPreference.addEventListener('change', onMotionPreferenceChange)
    return () => {
      motionPreference.removeEventListener('change', onMotionPreferenceChange)
      transition.cancel()
    }
  }, [animate, loading, scope, view])

  return (
    <div
      className={cn(styles.viewport, view === 'horizontal' && 'overflow-x-auto _custom-scroll-x')}
      aria-hidden={loading || undefined}
    >
      <ol
        ref={scope}
        className={view === 'horizontal' ? styles.horizontal : styles.vertical}
        data-slot="timeline"
        data-view={view}
        data-testid={loading ? undefined : 'event-timeline-list'}
      >
        {children}
      </ol>
    </div>
  )
}
