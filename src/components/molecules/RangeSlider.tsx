import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { formatDay, formatDayRange, formatMonth, yearOf, yearStart } from '../../lib/dates'
import { formatCount } from '../../lib/format'
import type { MonthBin } from '../../lib/select'
import type { DayRange } from '../../lib/types'
import styles from './RangeSlider.module.css'

interface Props {
  bounds: DayRange
  range: DayRange
  bins: MonthBin[]
  onChange: (range: DayRange) => void
  /** Fires once when a drag ends, or after each key press. */
  onCommit: () => void
  /** Drawn on the track, e.g. a playhead. */
  children?: ReactNode
}

type Handle = 'from' | 'to' | 'window'

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function RangeSlider({ bounds, range, bins, onChange, onCommit, children }: Props) {
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef<{ handle: Handle; startX: number; origin: DayRange } | null>(null)
  const [hovered, setHovered] = useState<MonthBin | null>(null)

  const total = bounds.to - bounds.from + 1
  const percent = (day: number) => ((day - bounds.from) / total) * 100
  const peak = useMemo(() => Math.max(1, ...bins.map((bin) => bin.count)), [bins])
  const years = useMemo(() => {
    const first = yearOf(bounds.from)
    return Array.from({ length: yearOf(bounds.to) - first + 1 }, (_, i) => first + i)
  }, [bounds])

  const move = (handle: Handle, origin: DayRange, delta: number) => {
    if (handle === 'from') {
      onChange({ ...origin, from: clamp(origin.from + delta, bounds.from, origin.to) })
    } else if (handle === 'to') {
      onChange({ ...origin, to: clamp(origin.to + delta, origin.from, bounds.to) })
    } else {
      const shift = clamp(delta, bounds.from - origin.from, bounds.to - origin.to)
      onChange({ from: origin.from + shift, to: origin.to + shift })
    }
  }

  const dayAt = (clientX: number) => {
    const box = track.current!.getBoundingClientRect()
    return bounds.from + ((clientX - box.left) / box.width) * total
  }

  const startDrag = (event: PointerEvent, handle: Handle) => {
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { handle, startX: event.clientX, origin: range }
  }

  const dragHandlers = (handle: Handle) => ({
    onPointerDown: (event: PointerEvent) => startDrag(event, handle),
    onPointerMove: (event: PointerEvent) => {
      if (!drag.current) return
      const { startX, origin } = drag.current
      move(handle, origin, Math.round(dayAt(event.clientX) - dayAt(startX)))
    },
    onLostPointerCapture: () => {
      if (!drag.current) return
      drag.current = null
      onCommit()
    },
  })

  const onKeyDown = (event: KeyboardEvent, handle: Handle) => {
    const steps: Record<string, number> = {
      ArrowLeft: -1,
      ArrowDown: -1,
      ArrowRight: 1,
      ArrowUp: 1,
      PageDown: -30,
      PageUp: 30,
      Home: -total,
      End: total,
    }
    const step = steps[event.key]
    if (step === undefined) return
    event.preventDefault()
    move(handle, range, step)
    onCommit()
  }

  /** Clicking outside the window centres it there. */
  const jump = (event: PointerEvent) => {
    const centre = (range.from + range.to) / 2
    move('window', range, Math.round(dayAt(event.clientX) - centre))
    onCommit()
  }

  const thumb = (handle: 'from' | 'to', label: string) => (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={handle === 'from' ? bounds.from : range.from}
      aria-valuemax={handle === 'from' ? range.to : bounds.to}
      aria-valuenow={range[handle]}
      aria-valuetext={formatDay(range[handle])}
      className={`${styles.thumb} ${styles[handle]}`}
      style={{ left: `${percent(range[handle] + (handle === 'to' ? 1 : 0))}%` }}
      onKeyDown={(event) => onKeyDown(event, handle)}
      {...dragHandlers(handle)}
    />
  )

  return (
    <div className={styles.slider}>
      <div
        ref={track}
        className={styles.track}
        onPointerDown={jump}
        onPointerMove={(event) => {
          const day = dayAt(event.clientX)
          setHovered(bins.find((bin) => day >= bin.from && day < bin.to + 1) ?? null)
        }}
        onPointerLeave={() => setHovered(null)}
      >
        {bins.map((bin) => (
          <span
            key={bin.from}
            className={styles.bar}
            data-active={(bin.from <= range.to && bin.to >= range.from) || undefined}
            data-hovered={bin === hovered || undefined}
            style={{
              left: `${percent(Math.max(bin.from, bounds.from))}%`,
              width: `${((bin.to - Math.max(bin.from, bounds.from) + 1) / total) * 100}%`,
              height: `${bin.count ? Math.max(4, (bin.count / peak) * 100) : 0}%`,
            }}
          />
        ))}
        <div
          className={styles.window}
          style={{
            left: `${percent(range.from)}%`,
            width: `${((range.to - range.from + 1) / total) * 100}%`,
          }}
          title={formatDayRange(range)}
          {...dragHandlers('window')}
        />
        {children}
        {thumb('from', 'Start date')}
        {thumb('to', 'End date')}
        {hovered && (
          <output
            className={styles.tooltip}
            style={{ left: `clamp(60px, ${percent(hovered.from)}%, calc(100% - 60px))` }}
          >
            <strong>{formatCount(hovered.count)}</strong> in {formatMonth(hovered.from)}
          </output>
        )}
      </div>
      <div className={styles.years}>
        {years.map((year) => {
          const from = Math.max(yearStart(year), bounds.from)
          const to = Math.min(yearStart(year + 1) - 1, bounds.to)
          const width = ((to - from + 1) / total) * 100
          return (
            <button
              key={year}
              type="button"
              className={styles.year}
              aria-label={`Show ${year}`}
              aria-pressed={range.from === from && range.to === to}
              style={{ width: `${width}%` }}
              onClick={() => {
                onChange({ from, to })
                onCommit()
              }}
            >
              {width > 4 && <span data-short={`’${String(year).slice(2)}`}>{year}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
