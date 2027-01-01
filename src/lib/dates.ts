import type { DayRange } from './types'

export const DAY = 86_400_000

const formatter = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options })

const dayMonthYear = formatter({ day: 'numeric', month: 'short', year: 'numeric' })
const weekday = formatter({ weekday: 'long' })
const monthYear = formatter({ month: 'short', year: 'numeric' })
const clock = formatter({ hour: '2-digit', minute: '2-digit' })

export const toDay = (ms: number, offsetMinutes: number) =>
  Math.floor((ms + offsetMinutes * 60_000) / DAY)

export const formatDay = (day: number) => dayMonthYear.format(day * DAY)
export const formatWeekday = (day: number) => weekday.format(day * DAY)
export const formatMonth = (day: number) => monthYear.format(day * DAY)
export const formatClock = (ms: number, offsetMinutes: number) =>
  clock.format(ms + offsetMinutes * 60_000)

/** "3 Mar 2024", "3–7 Mar 2024", "28 Feb – 3 Mar 2024", "30 Dec 2023 – 2 Jan 2024" */
export function formatDayRange({ from, to }: DayRange): string {
  if (from === to) return formatDay(from)
  const [d1, m1, y1] = formatDay(from).split(' ')
  const end = formatDay(to)
  const [, m2, y2] = end.split(' ')
  if (y1 !== y2) return `${d1} ${m1} ${y1} – ${end}`
  if (m1 !== m2) return `${d1} ${m1} – ${end}`
  return `${d1}–${end}`
}

export function formatDuration(ms: number): string {
  const minutes = Math.round(ms / 60_000)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return minutes % 60 ? `${hours} h ${minutes % 60} min` : `${hours} h`
  const days = Math.floor(hours / 24)
  return hours % 24 ? `${days} d ${hours % 24} h` : `${days} d`
}

export const dayToInput = (day: number) => new Date(day * DAY).toISOString().slice(0, 10)

export function inputToDay(value: string): number | null {
  const ms = Date.parse(`${value}T00:00:00Z`)
  return Number.isNaN(ms) ? null : ms / DAY
}

export const yearOf = (day: number) => new Date(day * DAY).getUTCFullYear()
export const yearStart = (year: number) => Date.UTC(year, 0, 1) / DAY

/** First day index of each month touching the range. */
export function monthStarts({ from, to }: DayRange): number[] {
  const first = new Date(from * DAY)
  const months: number[] = []
  for (let i = 0; ; i++) {
    const day = Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + i, 1) / DAY
    if (day > to) return months
    months.push(day)
  }
}
