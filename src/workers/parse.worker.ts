import { parseTimeline, TimelineFormatError } from '../lib/parseTimeline'
import type { Timeline } from '../lib/types'

export type ParseResult = { ok: true; timeline: Timeline } | { ok: false; message: string }

self.onmessage = async ({ data }: MessageEvent<Blob>) => {
  let result: ParseResult
  try {
    result = { ok: true, timeline: parseTimeline(JSON.parse(await data.text())) }
  } catch (error) {
    const message =
      error instanceof TimelineFormatError
        ? error.message
        : error instanceof SyntaxError
          ? 'This file is not valid JSON.'
          : 'This file could not be read.'
    result = { ok: false, message }
  }
  self.postMessage(result)
}
