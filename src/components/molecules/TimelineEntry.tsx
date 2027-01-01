import { MapPin } from 'lucide-react'
import { formatClock, formatDayRange, formatDuration } from '../../lib/dates'
import { formatKm } from '../../lib/format'
import { activityName } from '../../lib/modes'
import { placeName, type Entry } from '../../lib/select'
import { ModeMark } from '../atoms/ModeMark'
import styles from './TimelineEntry.module.css'

interface Props {
  entry: Entry
  /** Listed under a later day than it began, so its clock time would mislead. */
  startedEarlier: boolean
  selected: boolean
  onSelect: (entry: Entry) => void
}

export function TimelineEntry({ entry, startedEarlier, selected, onSelect }: Props) {
  const duration = formatDuration(entry.end - entry.start)
  const isVisit = entry.kind === 'visit'
  const title = isVisit
    ? (placeName(entry.semantic) ?? `Place at ${entry.at[1].toFixed(3)}, ${entry.at[0].toFixed(3)}`)
    : activityName(entry.activity)
  const several = entry.startDay !== entry.endDay

  return (
    <button
      type="button"
      className={styles.entry}
      aria-pressed={selected}
      onClick={() => onSelect(entry)}
    >
      <span className={styles.time}>
        {startedEarlier ? 'Earlier' : formatClock(entry.start, entry.startOffset)}
      </span>
      <span className={styles.icon}>
        {isVisit ? <MapPin size={16} aria-hidden /> : <ModeMark mode={entry.mode} />}
      </span>
      <span className={styles.body}>
        <span className={isVisit ? styles.place : undefined}>{title}</span>
        <span className={styles.detail}>
          {isVisit ? duration : `${formatKm(entry.meters)}, ${duration}`}
          {several && ` (${formatDayRange({ from: entry.startDay, to: entry.endDay })})`}
        </span>
      </span>
    </button>
  )
}
