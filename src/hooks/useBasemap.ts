import { useState } from 'react'
import { BASEMAPS, type Basemap } from '../lib/mapStyle'

const KEY = 'linimasa.basemap'

function saved(): Basemap {
  try {
    return BASEMAPS.find((basemap) => basemap === localStorage.getItem(KEY)) ?? 'colourful'
  } catch {
    return 'colourful' // Storage is blocked.
  }
}

/** The chosen map style, remembered between visits. */
export function useBasemap() {
  const [basemap, setBasemap] = useState(saved)
  const choose = (next: Basemap) => {
    setBasemap(next)
    try {
      localStorage.setItem(KEY, next)
    } catch {
      // Not remembered, but still applied.
    }
  }
  return [basemap, choose] as const
}
