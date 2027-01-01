import { usePlaybackState } from '../../hooks/usePlayback'
import type { Playback } from '../../lib/playback'
import type { DayRange } from '../../lib/types'
import styles from './Playhead.module.css'

/** Marks the date being played on the range slider. */
export function Playhead({ playback, bounds }: { playback: Playback; bounds: DayRange }) {
  const { active, move } = usePlaybackState(playback)
  if (!active) return null
  const left = ((move.startDay + 0.5 - bounds.from) / (bounds.to - bounds.from + 1)) * 100
  return <span aria-hidden className={styles.playhead} style={{ left: `${left}%` }} />
}
