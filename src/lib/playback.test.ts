import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { partialPath, Playback } from './playback'
import type { Move } from './types'

const move = (id: string, meters: number) => ({ id, meters, path: [[0, 0], [1, 0]] }) as unknown as Move

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  vi.stubGlobal('requestAnimationFrame', (tick: FrameRequestCallback) =>
    setTimeout(() => tick(performance.now()), 16),
  )
  vi.stubGlobal('cancelAnimationFrame', clearTimeout)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('cuts a path at the travelled distance', () => {
  const path: [number, number][] = [[0, 0], [1, 0], [2, 0]]
  expect(partialPath(path, 0)).toEqual([[0, 0], [0, 0]])
  expect(partialPath(path, 0.75)[2][0]).toBeCloseTo(1.5)
  expect(partialPath(path, 1).at(-1)![0]).toBeCloseTo(2)
  expect(partialPath([[1, 1], [1, 1]], 0.5)).toEqual([[1, 1], [1, 1]])
})

it('gives longer moves more time and covers every move', () => {
  const playback = new Playback([move('a', 0), move('b', 4000)]) // weights 1 and 3
  expect(playback.at(0)).toMatchObject({ done: 0, fraction: 0 })
  expect(playback.at(0.25)).toMatchObject({ done: 1, fraction: 0 })
  expect(playback.at(0.625)).toMatchObject({ done: 1, fraction: 0.5 })
  expect(playback.at(7)).toMatchObject({ progress: 1, done: 1, fraction: 1 })
})

it('plays to the end, then restarts', () => {
  const playback = new Playback([move('a', 0)])
  playback.play()
  expect(playback.getState().follow).toBe(true)
  playback.setFollow(false)
  vi.advanceTimersByTime(2500)
  expect(playback.getState().progress).toBeCloseTo(0.5, 1)
  playback.pause()
  const paused = playback.getState().progress
  vi.advanceTimersByTime(1000)
  expect(playback.getState().progress).toBe(paused)
  playback.play()
  vi.advanceTimersByTime(3000)
  expect(playback.getState()).toMatchObject({ playing: false, active: true, progress: 1 })
  playback.play()
  expect(playback.getState()).toMatchObject({ playing: true, progress: 0, follow: false })
  playback.setFollow(true)
  playback.stop()
  expect(playback.getState()).toMatchObject({ playing: false, active: false, follow: false })
})

it('does nothing without moves', () => {
  const playback = new Playback([])
  playback.play()
  expect(playback.getState().active).toBe(false)
})
