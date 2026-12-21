import { parseAsStringLiteral } from 'nuqs/server'

export const timelineViews = ['vertical', 'horizontal'] as const

export type TimelineView = (typeof timelineViews)[number]

export const timelineViewParser = parseAsStringLiteral(timelineViews).withOptions({ clearOnDefault: false })
