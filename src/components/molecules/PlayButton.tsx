import { Pause, Play } from 'lucide-react'
import { usePlaybackState } from '../../hooks/usePlayback'
import type { Playback } from '../../lib/playback'
import { Button } from '../atoms/Button'

export function PlayButton({ playback, onStart }: { playback: Playback; onStart: () => void }) {
  const { active, playing } = usePlaybackState(playback)
  return (
    <Button
      variant="solid"
      disabled={playback.empty}
      onClick={() => {
        if (playing) return playback.pause()
        playback.play()
        if (!active) onStart()
      }}
    >
      {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
      {playing ? 'Pause' : 'Play'}
    </Button>
  )
}
