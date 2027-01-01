import { useState } from 'react'
import { formatDay, formatWeekday } from '../../lib/dates'
import type { DayGroup, Entry } from '../../lib/select'
import { Button } from '../atoms/Button'
import { TimelineEntry } from '../molecules/TimelineEntry'
import styles from './DayList.module.css'

const PAGE = 30

interface Props {
  days: DayGroup[]
  selectedId: string | null
  onSelect: (entry: Entry) => void
}

export function DayList({ days, selectedId, onSelect }: Props) {
  const [shown, setShown] = useState(PAGE)

  if (!days.length) {
    return <p className={styles.empty}>Nothing recorded in this period. Try a wider date range.</p>
  }
  return (
    <>
      <ol>
        {days.slice(0, shown).map(({ day, entries }) => (
          <li key={day}>
            <h3 className={styles.day}>
              {formatDay(day)} <span>{formatWeekday(day)}</span>
            </h3>
            <ol>
              {entries.map((entry) => (
                <li key={entry.id}>
                  <TimelineEntry
                    entry={entry}
                    startedEarlier={entry.startDay < day}
                    selected={entry.id === selectedId}
                    onSelect={onSelect}
                  />
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
      {days.length > shown && (
        <div className={styles.more}>
          <Button onClick={() => setShown(shown + PAGE)}>
            Show {Math.min(PAGE, days.length - shown)} more days
          </Button>
        </div>
      )}
    </>
  )
}
