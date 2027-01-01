import { useEffect, useState } from 'react'
import { dayToInput, inputToDay } from '../../lib/dates'
import styles from './DateInput.module.css'

interface Props {
  label: string
  day: number
  min: number
  max: number
  onChange: (day: number) => void
}

export function DateInput({ label, day, min, max, onChange }: Props) {
  // Keeps a half-typed date in the field instead of snapping back mid-edit.
  const [draft, setDraft] = useState(dayToInput(day))
  useEffect(() => setDraft(dayToInput(day)), [day])

  return (
    <input
      type="date"
      aria-label={label}
      className={styles.input}
      value={draft}
      min={dayToInput(min)}
      max={dayToInput(max)}
      onChange={(event) => {
        setDraft(event.target.value)
        const next = inputToDay(event.target.value)
        if (next !== null && next >= min && next <= max) onChange(next)
      }}
      onBlur={() => setDraft(dayToInput(day))}
    />
  )
}
