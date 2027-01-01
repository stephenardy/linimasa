import { MODE_LABELS, MODES } from '../../lib/modes'
import type { Mode } from '../../lib/types'
import { ModeMark } from '../atoms/ModeMark'
import styles from './ModeFilter.module.css'

interface Props {
  active: ReadonlySet<Mode>
  onChange: (modes: ReadonlySet<Mode>) => void
}

/** Doubles as the map legend. */
export function ModeFilter({ active, onChange }: Props) {
  const toggle = (mode: Mode) => {
    const next = new Set(active)
    if (!next.delete(mode)) next.add(mode)
    onChange(next)
  }
  return (
    <fieldset className={styles.group}>
      <legend>Routes shown</legend>
      {MODES.map((mode) => (
        <label key={mode} className={styles.option}>
          <input type="checkbox" checked={active.has(mode)} onChange={() => toggle(mode)} />
          <ModeMark mode={mode} />
          {MODE_LABELS[mode]}
        </label>
      ))}
    </fieldset>
  )
}
