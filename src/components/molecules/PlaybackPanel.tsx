import { LocateFixed, X } from 'lucide-react'
import { usePlaybackState } from '../../hooks/usePlayback'
import { formatClock, formatDay, toDay } from '../../lib/dates'
import { formatKm } from '../../lib/format'
import { activityName } from '../../lib/modes'
import { SPEEDS, type Playback } from '../../lib/playback'
import { Button } from '../atoms/Button'
import { ModeMark } from '../atoms/ModeMark'
import styles from './PlaybackPanel.module.css'

interface Props {
  playback: Playback
  /** Zoom back out to everything in range. */
  onOverview: () => void
}

export function PlaybackPanel({ playback, onOverview }: Props) {
  const { active, move, fraction, progress, speed, follow } = usePlaybackState(playback)
  if (!active) return null
  const now = move.start + (move.end - move.start) * fraction
  const date = formatDay(toDay(now, move.startOffset))

  return (
    <section className={styles.panel} aria-label="Playback">
      <div className={styles.now}>
        <strong>{date}</strong>
        <span className={styles.clock}>{formatClock(now, move.startOffset)}</span>
      </div>
      <Button className={styles.close} aria-label="Stop playback" onClick={() => {
          playback.stop()
          if (follow) onOverview()
        }}
      >
        <X size={16} aria-hidden />
      </Button>
      <p className={styles.move}>
        <ModeMark mode={move.mode} />
        {activityName(move.activity)}, {formatKm(move.meters)}
      </p>
      <Button
        aria-pressed={follow}
        onClick={() => {
          playback.setFollow(!follow)
          if (follow) onOverview()
        }}
      >
        <LocateFixed size={16} aria-hidden />
        Follow
      </Button>
      <input
        type="range"
        aria-label="Playback position"
        aria-valuetext={date}
        min={0}
        max={1}
        step={0.001}
        value={progress}
        onChange={(event) => playback.seek(Number(event.target.value))}
      />
      <select
        aria-label="Playback speed"
        value={speed}
        onChange={(event) => playback.setSpeed(Number(event.target.value))}
      >
        {SPEEDS.map((value) => (
          <option key={value} value={value}>
            {value}×
          </option>
        ))}
      </select>
    </section>
  )
}
