import { describe, expect, it } from 'vitest'
import { formatDayRange, formatDuration, inputToDay } from './dates'
import { parseLatLng, parseTimeline } from './parseTimeline'
import { datesLabel, groupDays, groupPlaces, monthlyActivity, selectMoves, selectVisits } from './select'
import { MODES } from './modes'

const day = (value: string) => inputToDay(value)!
const range = (from: string, to: string) => ({ from: day(from), to: day(to) })
const visit = (start: string, end: string, extra = {}) => ({
  startTime: `${start}:00.000+07:00`,
  endTime: `${end}:00.000+07:00`,
  visit: {
    hierarchyLevel: 0,
    topCandidate: { placeId: 'A', semanticType: 'HOME', placeLocation: { latLng: '1.0°, 100.0°' } },
  },
  ...extra,
})

const sample = {
  semanticSegments: [
    visit('2024-01-01T08:00', '2024-01-01T10:00'),
    {
      startTime: '2024-01-01T10:00:00.000+07:00',
      endTime: '2024-01-01T12:00:00.000+07:00',
      timelinePath: [
        { point: '1.0°, 100.0°', time: '2024-01-01T09:30:00.000+07:00' },
        { point: '1.5°, 100.5°', time: '2024-01-01T10:15:00.000+07:00' },
        { point: '3.0°, 103.0°', time: '2024-01-01T13:00:00.000+07:00' },
        { point: '3.1°, 103.1°', time: '2024-01-01T13:20:00.000+07:00' },
        { point: '9.0°, 109.0°', time: '2024-01-01T20:00:00.000+07:00' },
      ],
    },
    {
      startTime: '2024-01-01T10:00:00.000+07:00',
      endTime: '2024-01-01T10:30:00.000+07:00',
      activity: {
        start: { latLng: '1.0°, 100.0°' },
        end: { latLng: '2.0°, 101.0°' },
        distanceMeters: 5000,
        topCandidate: { type: 'IN_BUS' },
      },
    },
    visit('2024-01-31T22:00', '2024-02-02T06:00'),
    visit('2024-02-05T08:00', '2024-02-05T09:00'),
  ],
}

describe('dates', () => {
  it('shortens ranges that share a month or year', () => {
    expect(formatDayRange(range('2024-03-03', '2024-03-03'))).toBe('3 Mar 2024')
    expect(formatDayRange(range('2024-03-03', '2024-03-07'))).toBe('3–7 Mar 2024')
    expect(formatDayRange(range('2024-02-28', '2024-03-03'))).toBe('28 Feb – 3 Mar 2024')
    expect(formatDayRange(range('2023-12-30', '2024-01-02'))).toBe('30 Dec 2023 – 2 Jan 2024')
  })
  it('formats durations', () => {
    expect(formatDuration(45 * 60_000)).toBe('45 min')
    expect(formatDuration(90 * 60_000)).toBe('1 h 30 min')
    expect(formatDuration(49 * 3_600_000)).toBe('2 d 1 h')
  })
  it('rejects incomplete date input', () => expect(inputToDay('')).toBeNull())
})

describe('parseTimeline', () => {
  it('reads coordinates as lng/lat and rejects junk', () => {
    expect(parseLatLng('-33.86°, 151.21°')).toEqual([151.21, -33.86])
    expect(parseLatLng('95°, 10°')).toBeNull()
    expect(parseLatLng('nope')).toBeNull()
  })
  it('routes a move through its GPS points and keeps leftovers as unknown', () => {
    const { moves } = parseTimeline(sample)
    expect(moves).toHaveLength(2)
    expect(moves[0]).toMatchObject({ mode: 'vehicle', path: [[100, 1], [100.5, 1.5], [101, 2]] })
    expect(moves[1]).toMatchObject({ mode: 'other', path: [[103, 3], [103.1, 3.1]] })
  })
  it('uses the local time zone of the segment for its calendar day', () => {
    const { visits } = parseTimeline({
      semanticSegments: [
        visit('2024-01-01T23:30', '2024-01-01T23:45', {
          startTimeTimezoneUtcOffsetMinutes: 480,
          endTimeTimezoneUtcOffsetMinutes: 480,
        }),
      ],
    })
    expect(visits[0].startDay).toBe(day('2024-01-02'))
  })
  it('rejects other JSON files', () => {
    expect(() => parseTimeline({ hello: 1 })).toThrow(/semanticSegments/)
    expect(() => parseTimeline(null)).toThrow(/semanticSegments/)
    expect(() => parseTimeline({ semanticSegments: [] })).toThrow(/No visits/)
  })
})

describe('selection', () => {
  const timeline = parseTimeline(sample)
  it('includes stays that only partly overlap the range', () => {
    expect(selectVisits(timeline, range('2024-02-01', '2024-02-01'))).toHaveLength(1)
    expect(selectVisits(timeline, range('2024-02-03', '2024-02-04'))).toHaveLength(0)
  })
  it('filters by mode', () => {
    const all = range('2024-01-01', '2024-12-31')
    expect(selectMoves(timeline, all, new Set(MODES))).toHaveLength(2)
    expect(selectMoves(timeline, all, new Set(['vehicle']))).toHaveLength(1)
  })
  it('labels places with their dates', () => {
    expect(datesLabel(timeline.visits.slice(0, 2))).toBe('1 Jan 2024, 31 Jan – 2 Feb 2024')
    expect(groupPlaces(timeline.visits)[0]).toMatchObject({
      name: 'Home',
      visits: 3,
      dates: '3 visits, 1 Jan – 5 Feb 2024',
    })
  })
  it('groups days newest first and clamps earlier stays to the range', () => {
    const r = range('2024-02-01', '2024-02-05')
    expect(groupDays(selectVisits(timeline, r), r).map((g) => g.day)).toEqual([
      day('2024-02-05'),
      day('2024-02-01'),
    ])
  })
  it('bins every item by month', () => {
    expect(monthlyActivity(timeline).map((b) => b.count)).toEqual([4, 1])
  })
})
