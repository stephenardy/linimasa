import { formatDayRange } from '../../lib/dates'
import { formatCount } from '../../lib/format'
import type { DayRange, Trip } from '../../lib/types'
import styles from './TripSelect.module.css'

interface Props {
  trips: Trip[]
  range: DayRange
  onSelect: (range: DayRange) => void
}

export function TripSelect({ trips, range, onSelect }: Props) {
  if (!trips.length) return null
  const selected = trips.find((t) => t.startDay === range.from && t.endDay === range.to)
  return (
    <label className={styles.field}>
      <span>Jump to a trip</span>
      <select
        value={selected?.id ?? ''}
        onChange={(event) => {
          const trip = trips.find((t) => t.id === event.target.value)
          if (trip) onSelect({ from: trip.startDay, to: trip.endDay })
        }}
      >
        <option value="" disabled>
          Choose one of {trips.length}
        </option>
        {trips.toReversed().map((trip) => (
          <option key={trip.id} value={trip.id}>
            {formatDayRange({ from: trip.startDay, to: trip.endDay })} ·{' '}
            {formatCount(trip.kmFromHome)} km away
          </option>
        ))}
      </select>
    </label>
  )
}
