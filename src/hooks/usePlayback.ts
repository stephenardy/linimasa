import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { Playback } from '../lib/playback'
import type { Move } from '../lib/types'

/** A fresh playback per selection; changing dates or routes ends the old one. */
export function usePlayback(moves: Move[]) {
  const playback = useMemo(() => new Playback(moves), [moves])
  useEffect(() => () => playback.stop(), [playback])
  return playback
}

export const usePlaybackState = (playback: Playback) =>
  useSyncExternalStore(playback.subscribe, playback.getState)
