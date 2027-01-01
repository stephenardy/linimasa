import { toDay } from './dates'
import { modeOf } from './modes'
import type { LngLat, Move, Timeline, Trip, Visit } from './types'

interface RawSegment {
  startTime: string
  endTime: string
  startTimeTimezoneUtcOffsetMinutes?: number
  endTimeTimezoneUtcOffsetMinutes?: number
  timelinePath?: { point: string; time: string }[]
  visit?: {
    hierarchyLevel?: number
    topCandidate?: {
      placeId?: string
      semanticType?: string
      placeLocation?: { latLng?: string }
    }
  }
  activity?: {
    start?: { latLng?: string }
    end?: { latLng?: string }
    distanceMeters?: number
    topCandidate?: { type?: string }
  }
  timelineMemory?: { trip?: { distanceFromOriginKms?: number } }
}

interface Fix {
  t: number
  at: LngLat
  offset: number
}

/** Unlabelled GPS points further apart than this are not joined by a line. */
const MAX_GAP = 60 * 60_000

export class TimelineFormatError extends Error {}

/** "-33.86°, 151.21°" -> [151.21, -33.86] */
export function parseLatLng(value: string | undefined): LngLat | null {
  const match = value?.match(/^\s*(?:geo:)?(-?[\d.]+)°?\s*,\s*(-?[\d.]+)°?\s*$/)
  if (!match) return null
  const lat = Number(match[1])
  const lng = Number(match[2])
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return null
  return [lng, lat]
}

function offsetOf(iso: string): number {
  const match = iso.match(/([+-])(\d\d):?(\d\d)$/)
  if (!match) return 0
  return (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3]))
}

export function haversine([lng1, lat1]: LngLat, [lng2, lat2]: LngLat): number {
  const rad = Math.PI / 180
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2
  return 12_742_000 * Math.asin(Math.min(1, Math.sqrt(a)))
}

const pathLength = (path: LngLat[]) =>
  path.reduce((sum, point, i) => (i ? sum + haversine(path[i - 1], point) : 0), 0)

function spanOf(raw: RawSegment, id: string) {
  const start = Date.parse(raw.startTime)
  const end = Date.parse(raw.endTime)
  if (Number.isNaN(start) || Number.isNaN(end)) return null
  const startOffset = raw.startTimeTimezoneUtcOffsetMinutes ?? offsetOf(raw.startTime)
  const endOffset = raw.endTimeTimezoneUtcOffsetMinutes ?? offsetOf(raw.endTime)
  const startDay = toDay(start, startOffset)
  return {
    id,
    start,
    end,
    startOffset,
    endOffset,
    startDay,
    endDay: Math.max(startDay, toDay(end, endOffset)),
  }
}

export function parseTimeline(json: unknown): Timeline {
  const segments = (json as { semanticSegments?: RawSegment[] } | null)?.semanticSegments
  if (!Array.isArray(segments)) {
    throw new TimelineFormatError(
      'This file has no "semanticSegments". Export it on your Android phone: Settings → Location → Location services → Timeline → Export Timeline data.',
    )
  }

  const visits: Visit[] = []
  const moves: Move[] = []
  const trips: Trip[] = []
  const fixes: Fix[] = []

  segments.forEach((raw, i) => {
    for (const { point, time } of raw.timelinePath ?? []) {
      const at = parseLatLng(point)
      const t = Date.parse(time)
      if (at && !Number.isNaN(t)) fixes.push({ t, at, offset: offsetOf(time) })
    }

    const span = spanOf(raw, `s${i}`)
    if (!span) return

    if (raw.visit) {
      // Level 1+ are sub-places (a shop inside a mall) nested in a level 0 visit;
      // keeping them would count the same time twice.
      const top = raw.visit.topCandidate
      const at = parseLatLng(top?.placeLocation?.latLng)
      if (raw.visit.hierarchyLevel || !at) return
      visits.push({
        ...span,
        kind: 'visit',
        placeId: top?.placeId || at.join(),
        semantic: top?.semanticType ?? 'UNKNOWN',
        at,
      })
    } else if (raw.activity) {
      const from = parseLatLng(raw.activity.start?.latLng)
      const to = parseLatLng(raw.activity.end?.latLng)
      if (!from || !to) return
      const activity = raw.activity.topCandidate?.type ?? 'UNKNOWN'
      moves.push({
        ...span,
        kind: 'move',
        activity,
        mode: modeOf(activity),
        meters: raw.activity.distanceMeters ?? 0,
        path: [from, to],
      })
    } else if (raw.timelineMemory?.trip) {
      trips.push({
        ...span,
        kind: 'trip',
        kmFromHome: raw.timelineMemory.trip.distanceFromOriginKms ?? 0,
      })
    }
  })

  visits.sort((a, b) => a.start - b.start)
  moves.sort((a, b) => a.start - b.start)
  fixes.sort((a, b) => a.t - b.t)

  attachFixes(fixes, visits, moves)

  const all = [...visits, ...moves]
  if (!all.length) throw new TimelineFormatError('No visits or trips were found in this file.')

  let firstDay = Infinity
  let lastDay = -Infinity
  for (const item of all) {
    firstDay = Math.min(firstDay, item.startDay)
    lastDay = Math.max(lastDay, item.endDay)
  }
  return { visits, moves, trips, firstDay, lastDay }
}

/**
 * Google stores GPS points separately from the activity they belong to. Points
 * during an activity give it its real route; points during a visit are jitter
 * around the place; leftovers become unlabelled moves.
 */
function attachFixes(fixes: Fix[], visits: Visit[], moves: Move[]) {
  const spans = [...visits, ...moves].sort((a, b) => a.start - b.start)
  const routes = new Map<Move, LngLat[]>()
  const leftovers: Fix[][] = []
  let cursor = 0
  let previousLeftover: Fix | null = null

  for (const fix of fixes) {
    while (cursor < spans.length && spans[cursor].end < fix.t) cursor++
    const span = spans[cursor]
    if (span && span.start <= fix.t) {
      previousLeftover = null
      if (span.kind === 'move') {
        const route = routes.get(span)
        if (route) route.push(fix.at)
        else routes.set(span, [fix.at])
      }
      continue
    }
    if (previousLeftover && fix.t - previousLeftover.t <= MAX_GAP) leftovers.at(-1)!.push(fix)
    else leftovers.push([fix])
    previousLeftover = fix
  }

  for (const [move, route] of routes) {
    move.path = [move.path[0], ...route, move.path[1]]
  }

  leftovers.forEach((group, i) => {
    if (group.length < 2) return
    const first = group[0]
    const last = group[group.length - 1]
    const path = group.map((fix) => fix.at)
    moves.push({
      id: `p${i}`,
      kind: 'move',
      activity: 'UNKNOWN',
      mode: 'other',
      start: first.t,
      end: last.t,
      startOffset: first.offset,
      endOffset: last.offset,
      startDay: toDay(first.t, first.offset),
      endDay: toDay(last.t, last.offset),
      meters: pathLength(path),
      path,
    })
  })
  moves.sort((a, b) => a.start - b.start)
}
