import type { Mode } from '../../lib/types'
import styles from './ModeMark.module.css'

/** The line swatch that ties a row or legend item to its route on the map. */
export const ModeMark = ({ mode }: { mode: Mode }) => (
  <span
    aria-hidden
    className={`${styles.mark} ${mode === 'flight' ? styles.dashed : ''}`}
    style={{ borderColor: `var(--mode-${mode})` }}
  />
)
