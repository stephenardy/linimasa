export type LngLat = [number, number]
export type Mode = 'moto' | 'vehicle' | 'foot' | 'flight' | 'other'

/**
 * All `start`/`end` values are real epoch ms. `startDay`/`endDay` are whole-day
 * indexes (days since 1970-01-01) on the local calendar of where it happened,
 * so filtering never depends on the viewer's browser time zone.
 */
interface Span {
  id: string
  start: number
  end: number
  /** Local offsets from UTC in minutes. */
  startOffset: number
  endOffset: number
  startDay: number
  endDay: number
}

export interface Visit extends Span {
  kind: 'visit'
  placeId: string
  semantic: string
  at: LngLat
}

export interface Move extends Span {
  kind: 'move'
  mode: Mode
  /** Raw Google activity type, e.g. IN_TRAIN. */
  activity: string
  meters: number
  path: LngLat[]
}

export interface Trip extends Span {
  kind: 'trip'
  kmFromHome: number
}

export interface Timeline {
  visits: Visit[]
  moves: Move[]
  trips: Trip[]
  firstDay: number
  lastDay: number
}

/** Inclusive range of day indexes. */
export interface DayRange {
  from: number
  to: number
}
