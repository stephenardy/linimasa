import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatDayRange } from '../../lib/dates'
import { formatCount } from '../../lib/format'
import type { MonthBin } from '../../lib/select'
import type { DayRange } from '../../lib/types'
import type { Playback } from '../../lib/playback'
import { Button } from '../atoms/Button'
import { DateInput } from '../atoms/DateInput'
import { Playhead } from '../atoms/Playhead'
import { PlayButton } from '../molecules/PlayButton'
import { RangeSlider } from '../molecules/RangeSlider'
import styles from './RangeBar.module.css'

interface Props {
  bounds: DayRange
  range: DayRange
  bins: MonthBin[]
  onChange: (range: DayRange) => void
  onCommit: () => void
  playback: Playback
  onPlay: () => void
}

export function RangeBar({ bounds, range, bins, onChange, onCommit, playback, onPlay }: Props) {
  const length = range.to - range.from + 1
  const apply = (next: DayRange) => {
    onChange(next)
    onCommit()
  }
  const presets = [
    { label: '30 days', from: Math.max(bounds.from, bounds.to - 29), to: bounds.to },
    { label: '90 days', from: Math.max(bounds.from, bounds.to - 89), to: bounds.to },
    { label: 'All', ...bounds },
  ]
  const step = (direction: 1 | -1) => {
    const shift = Math.max(
      bounds.from - range.from,
      Math.min(bounds.to - range.to, direction * length),
    )
    apply({ from: range.from + shift, to: range.to + shift })
  }

  return (
    <section className={styles.bar} aria-label="Date range">
      <div className={styles.controls}>
        <Button aria-label="Previous period" disabled={range.from <= bounds.from} onClick={() => step(-1)}>
          <ChevronLeft size={18} aria-hidden />
        </Button>
        <Button aria-label="Next period" disabled={range.to >= bounds.to} onClick={() => step(1)}>
          <ChevronRight size={18} aria-hidden />
        </Button>
        <PlayButton playback={playback} onStart={onPlay} />
        <h2 className={styles.label}>
          {formatDayRange(range)}
          <span>
            {formatCount(length)} {length === 1 ? 'day' : 'days'}
          </span>
        </h2>
        <div className={styles.presets}>
          {presets.map(({ label, from, to }) => (
            <Button
              key={label}
              aria-pressed={range.from === from && range.to === to}
              onClick={() => apply({ from, to })}
            >
              {label}
            </Button>
          ))}
        </div>
        <div className={styles.dates}>
          <DateInput
            label="From"
            day={range.from}
            min={bounds.from}
            max={bounds.to}
            onChange={(from) => apply({ from, to: Math.max(from, range.to) })}
          />
          <span>to</span>
          <DateInput
            label="To"
            day={range.to}
            min={bounds.from}
            max={bounds.to}
            onChange={(to) => apply({ from: Math.min(range.from, to), to })}
          />
        </div>
      </div>
      <RangeSlider bounds={bounds} range={range} bins={bins} onChange={onChange} onCommit={onCommit}>
        <Playhead playback={playback} bounds={bounds} />
      </RangeSlider>
    </section>
  )
}
