import { haversine } from './parseTimeline'
import type { LngLat, Move } from './types'

export const SPEEDS = [0.5, 1, 2, 4]

/** Seconds at 1x. Long ranges are squeezed so ten years stays watchable. */
const PER_MOVE = 0.8
const MIN_TOTAL = 5
const MAX_TOTAL = 90

export interface PlaybackState {
  active: boolean
  playing: boolean
  speed: number
  /** The map keeps the traveller centred. */
  follow: boolean
  /** 0 to 1 through the whole playback. */
  progress: number
  /** Moves fully drawn so far; the next one is `move`. */
  done: number
  move: Move
  /** 0 to 1 through the current move. */
  fraction: number
}

/** The part of a path travelled after `fraction` of its length, ending at the traveller. */
export function partialPath(path: LngLat[], fraction: number): LngLat[] {
  const lengths = path.slice(1).map((point, i) => haversine(path[i], point))
  let left = lengths.reduce((sum, length) => sum + length, 0) * fraction
  const result = [path[0]]
  for (let i = 0; i < lengths.length; i++) {
    if (left >= lengths[i]) {
      result.push(path[i + 1])
      left -= lengths[i]
      continue
    }
    const t = left / lengths[i]
    const [a, b] = [path[i], path[i + 1]]
    result.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    break
  }
  return result
}

/**
 * Plays moves back to back, skipping the time spent standing still. Kept outside
 * React so 60 updates a second only reach the components that subscribe.
 */
export class Playback {
  readonly duration: number
  private readonly moves: Move[]
  /** Cumulative end of each move, 0 to 1. Longer moves get more screen time. */
  private readonly ends: number[] = []
  private readonly listeners = new Set<() => void>()
  private state: PlaybackState
  private frame = 0

  constructor(moves: Move[]) {
    this.moves = moves
    this.duration = Math.min(MAX_TOTAL, Math.max(MIN_TOTAL, moves.length * PER_MOVE))
    const weights = moves.map((move) => 1 + Math.sqrt(move.meters / 1000))
    const total = weights.reduce((sum, weight) => sum + weight, 0)
    let sum = 0
    for (const weight of weights) this.ends.push((sum += weight) / total)
    if (moves.length) this.ends[moves.length - 1] = 1
    this.state = { active: false, playing: false, follow: false, speed: 1, ...this.at(0) }
  }

  get empty() {
    return this.moves.length === 0
  }

  getState = () => this.state

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  play() {
    if (this.empty || this.state.playing) return
    // Every run opens in follow mode; after that the choice is the user's.
    const follow = this.state.active ? this.state.follow : true
    const restart = this.state.progress >= 1 ? this.at(0) : {}
    this.set({ ...restart, follow, active: true, playing: true })
    let last = performance.now()
    const tick = (now: number) => {
      // Capped so returning from a background tab does not skip ahead.
      const seconds = Math.min(0.1, Math.max(0, now - last) / 1000)
      last = now
      const progress = this.state.progress + (seconds * this.state.speed) / this.duration
      this.set({ ...this.at(progress), playing: progress < 1 })
      if (this.state.playing) this.frame = requestAnimationFrame(tick)
    }
    this.frame = requestAnimationFrame(tick)
  }

  pause() {
    if (!this.state.playing) return
    cancelAnimationFrame(this.frame)
    this.set({ playing: false })
  }

  stop() {
    cancelAnimationFrame(this.frame)
    if (this.state.active) this.set({ ...this.at(0), active: false, playing: false, follow: false })
  }

  seek(progress: number) {
    this.set(this.at(progress))
  }

  setSpeed(speed: number) {
    this.set({ speed })
  }

  setFollow(follow: boolean) {
    if (follow !== this.state.follow) this.set({ follow })
  }

  at(value: number): Pick<PlaybackState, 'progress' | 'done' | 'move' | 'fraction'> {
    const progress = Math.min(1, Math.max(0, value))
    let low = 0
    let high = Math.max(0, this.moves.length - 1)
    while (low < high) {
      const mid = (low + high) >> 1
      if (this.ends[mid] > progress) high = mid
      else low = mid + 1
    }
    const from = low ? this.ends[low - 1] : 0
    const fraction = this.empty ? 0 : (progress - from) / (this.ends[low] - from)
    return { progress, done: low, move: this.moves[low], fraction }
  }

  private set(change: Partial<PlaybackState>) {
    this.state = { ...this.state, ...change }
    for (const listener of this.listeners) listener()
  }
}
