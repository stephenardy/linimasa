import type { Map as MapLibre } from 'maplibre-gl'
import { boundsOf } from './geojson'
import type { Playback } from './playback'
import { partialPath } from './playback'
import type { Move } from './types'

/** Seconds to close most of the gap. Zoom is slower so short hops do not pump it. */
const CENTER_LAG = 0.12
const ZOOM_LAG = 1.2
const MAX_ZOOM = 14

const ease = (seconds: number, lag: number) => 1 - Math.exp(-seconds / lag)

/** Keeps the traveller centred while `follow` is on; any manual pan or zoom turns it off. */
export function followCamera(map: MapLibre, playback: Playback) {
  let frame = 0
  let last = performance.now()
  let zoomedFor: Move | null = null
  let targetZoom = map.getZoom()

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const seconds = Math.min(0.1, Math.max(0, now - last) / 1000)
    last = now
    const { follow, move, fraction } = playback.getState()
    if (!follow) return

    if (zoomedFor !== move) {
      zoomedFor = move
      const camera = map.cameraForBounds(boundsOf(move.path)!, { padding: 60, maxZoom: MAX_ZOOM })
      targetZoom = camera?.zoom ?? targetZoom
    }
    const [lng, lat] = partialPath(move.path, fraction).at(-1)!
    const center = map.getCenter()
    const zoom = map.getZoom()
    const dLng = lng - center.lng
    const dLat = lat - center.lat
    const dZoom = targetZoom - zoom
    // Settled, e.g. while paused: stop redrawing the map.
    if (Math.abs(dLng) < 1e-6 && Math.abs(dLat) < 1e-6 && Math.abs(dZoom) < 0.005) return
    const pull = ease(seconds, CENTER_LAG)
    map.jumpTo({
      center: [center.lng + dLng * pull, center.lat + dLat * pull],
      zoom: zoom + dZoom * ease(seconds, ZOOM_LAG),
    })
  }
  frame = requestAnimationFrame(tick)

  // Released on press, not on drag: moving the camera every frame would otherwise
  // cancel the gesture before it starts. `movestart` covers the zoom buttons.
  const release = () => playback.setFollow(false)
  const onMoveStart = (event: { originalEvent?: unknown }) => {
    if (event.originalEvent) release()
  }
  map.on('mousedown', release)
  map.on('touchstart', release)
  map.on('wheel', release)
  map.on('movestart', onMoveStart)

  return () => {
    cancelAnimationFrame(frame)
    map.off('mousedown', release)
    map.off('touchstart', release)
    map.off('wheel', release)
    map.off('movestart', onMoveStart)
  }
}
