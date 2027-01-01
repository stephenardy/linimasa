import { formatDayRange, monthStarts } from './dates'
import type { DayRange, LngLat, Mode, Move, Timeline, Visit } from './types'

export type Entry = Visit | Move

export interface Place {
  placeId: string
  name: string | null
  at: LngLat
  visits: number
  /** Total time spent, ms. */
  duration: number
  dates: string
}

export interface DayGroup {
  day: number
  entries: Entry[]
}

const overlaps = (item: { startDay: number; endDay: number }, range: DayRange) =>
  item.startDay <= range.to && item.endDay >= range.from

export function placeName(semantic: string): string | null {
  if (semantic.endsWith('HOME')) return 'Home'
  if (semantic.endsWith('WORK')) return 'Work'
  return null
}

export const selectVisits = (timeline: Timeline, range: DayRange) =>
  timeline.visits.filter((visit) => overlaps(visit, range))

export const selectMoves = (timeline: Timeline, range: DayRange, modes: ReadonlySet<Mode>) =>
  timeline.moves.filter((move) => modes.has(move.mode) && overlaps(move, range))

/** Up to two stays are spelled out; more are summarised as a count and span. */
export function datesLabel(visits: Visit[]): string {
  const stays = [
    ...new Set(visits.map((v) => formatDayRange({ from: v.startDay, to: v.endDay }))),
  ]
  if (stays.length <= 2) return stays.join(', ')
  const from = Math.min(...visits.map((v) => v.startDay))
  const to = Math.max(...visits.map((v) => v.endDay))
  return `${visits.length} visits, ${formatDayRange({ from, to })}`
}

export function groupPlaces(visits: Visit[]): Place[] {
  const byPlace = new Map<string, Visit[]>()
  for (const visit of visits) {
    const list = byPlace.get(visit.placeId)
    if (list) list.push(visit)
    else byPlace.set(visit.placeId, [visit])
  }
  return [...byPlace].map(([placeId, list]) => ({
    placeId,
    name: list.map((v) => placeName(v.semantic)).find(Boolean) ?? null,
    at: list[0].at,
    visits: list.length,
    duration: list.reduce((sum, v) => sum + v.end - v.start, 0),
    dates: datesLabel(list),
  }))
}

/** Newest day first, each day in chronological order. */
export function groupDays(entries: Entry[], range: DayRange): DayGroup[] {
  const byDay = new Map<number, Entry[]>()
  for (const entry of entries) {
    // A stay that began before the range is listed on the first visible day.
    const day = Math.max(entry.startDay, range.from)
    const list = byDay.get(day)
    if (list) list.push(entry)
    else byDay.set(day, [entry])
  }
  return [...byDay]
    .sort(([a], [b]) => b - a)
    .map(([day, list]) => ({ day, entries: list.sort((a, b) => a.start - b.start) }))
}

export interface MonthBin {
  from: number
  to: number
  count: number
}

/** Visits and moves started per calendar month, for the slider histogram. */
export function monthlyActivity(timeline: Timeline): MonthBin[] {
  const starts = monthStarts({ from: timeline.firstDay, to: timeline.lastDay })
  const bins = starts.map((from, i) => ({
    from,
    to: (starts[i + 1] ?? timeline.lastDay + 1) - 1,
    count: 0,
  }))
  for (const item of [...timeline.visits, ...timeline.moves]) {
    let low = 0
    let high = bins.length - 1
    while (low < high) {
      const mid = (low + high + 1) >> 1
      if (bins[mid].from <= item.startDay) low = mid
      else high = mid - 1
    }
    bins[low].count++
  }
  return bins
}
