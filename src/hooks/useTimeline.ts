import { useCallback, useEffect, useRef, useState } from 'react'
import type { Timeline } from '../lib/types'
import type { ParseResult } from '../workers/parse.worker'

export type TimelineState =
  | { status: 'empty'; error?: string }
  | { status: 'loading' }
  | { status: 'ready'; timeline: Timeline }

/** Parses in a worker so a 30+ MB export never freezes the page. Nothing is uploaded. */
export function useTimeline() {
  const [state, setState] = useState<TimelineState>({ status: 'empty' })
  const worker = useRef<Worker | null>(null)

  const load = useCallback((file: Blob) => {
    worker.current?.terminate()
    setState({ status: 'loading' })
    const current = new Worker(new URL('../workers/parse.worker.ts', import.meta.url), {
      type: 'module',
    })
    worker.current = current
    current.onmessage = ({ data }: MessageEvent<ParseResult>) => {
      current.terminate()
      setState(
        data.ok
          ? { status: 'ready', timeline: data.timeline }
          : { status: 'empty', error: data.message },
      )
    }
    current.onerror = () => {
      current.terminate()
      setState({ status: 'empty', error: 'This file could not be read.' })
    }
    current.postMessage(file)
  }, [])

  useEffect(() => () => worker.current?.terminate(), [])

  return { state, load }
}
