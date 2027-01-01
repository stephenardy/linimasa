import { GeoJSONSource, Marker, type Map as MapLibre } from 'maplibre-gl'
import { followCamera } from './followCamera'
import { mapColors, PLACE_LAYER, PLACES, PLAY, PLAY_LAYER, revealed, ROUTE_CASING } from './mapStyle'
import { partialPath, type Playback } from './playback'
import { createTraveller } from './traveller'
import type { Move, Visit } from './types'

const played = (yes: number, no: number) => [
  'case',
  ['boolean', ['feature-state', 'played'], false],
  yes,
  no,
]

/** Marks the first `count` ids as played, touching only what changed. */
function progressMarker(map: MapLibre, source: string, ids: string[]) {
  let current = 0
  return (count: number) => {
    for (; current < count; current++) {
      map.setFeatureState({ source, id: ids[current] }, { played: true })
    }
    while (current > count) {
      current--
      map.setFeatureState({ source, id: ids[current] }, { played: false })
    }
  }
}

/**
 * Draws a playback on the map. Only the current route stands out; the others stay
 * faint so they do not pile up. Places appear when first reached, through feature
 * state, which avoids rebuilding the map data on every frame.
 */
export function animatePlayback(map: MapLibre, playback: Playback, visits: Visit[], colors: ReturnType<typeof mapColors>) {
  const changes: [layer: string, property: string, value: unknown][] = [
    [ROUTE_CASING, 'line-opacity', 0],
    ['routes-line', 'line-opacity', 0.1],
    ['routes-flight', 'line-opacity', 0.1],
    ['routes-date', 'text-opacity', 0],
    [PLACE_LAYER, 'circle-opacity', played(0.85, 0)],
    [PLACE_LAYER, 'circle-stroke-opacity', played(1, 0)],
    ['places-date', 'text-opacity', played(1, 0)],
  ]
  const paint = changes.filter(([layer]) => map.getLayer(layer))
  let removed = false
  map.once('remove', () => {
    removed = true
  })
  const original = paint.map(([layer, property]) => map.getPaintProperty(layer, property as never))
  const setPaint = (values: unknown[]) =>
    paint.forEach(([layer, property], i) =>
      map.setPaintProperty(layer, property as never, values[i] as never),
    )
  setPaint(paint.map(([, , value]) => value))

  // Visits are in time order, so first arrivals are too.
  const firstArrival = new Map<string, number>()
  for (const { placeId, start } of visits) {
    if (!firstArrival.has(placeId)) firstArrival.set(placeId, start)
  }
  const arrivals = [...firstArrival.values()]

  const markPlaces = progressMarker(map, PLACES, [...firstArrival.keys()])

  const traveller = createTraveller()
  const marker = new Marker({ element: traveller.element })
  let shownPlaces = 0
  let requested: Move | null = null
  let loaded: Move | null = null

  // Each route is loaded once, then revealed by a paint property, which applies in the
  // same frame as the traveller. Growing the line itself would trail behind it.
  const loadRoute = async (move: Move) => {
    requested = move
    await map.getSource<GeoJSONSource>(PLAY)?.setData({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: move.path },
      properties: {},
    })
    if (requested !== move) return // Overtaken by a later route, or stopped.
    loaded = move
    draw() // Nothing else would redraw while paused.
  }

  const draw = () => {
    const { move, fraction, progress } = playback.getState()
    const finished = progress >= 1
    const now = finished ? Infinity : move.start + (move.end - move.start) * fraction
    while (shownPlaces < arrivals.length && arrivals[shownPlaces] <= now) shownPlaces++
    while (shownPlaces > 0 && arrivals[shownPlaces - 1] > now) shownPlaces--
    markPlaces(shownPlaces)

    const path = partialPath(move.path, fraction)
    marker.setLngLat(path[path.length - 1]).addTo(map)
    // Direction of the segment being travelled, as seen on screen.
    const from = map.project(path[path.length - 2])
    const to = map.project(move.path[path.length - 1])
    traveller.update(move.mode, to.x - from.x, to.y - from.y)
    if (requested !== move) void loadRoute(move)
    map.setPaintProperty(
      PLAY_LAYER,
      'line-gradient',
      revealed(colors[move.mode], loaded === move ? fraction : 0),
      { validate: false },
    )
  }
  draw()
  const unsubscribe = playback.subscribe(draw)
  const stopFollowing = followCamera(map, playback)

  return () => {
    unsubscribe()
    requested = null
    stopFollowing()
    marker.remove()
    if (removed) return // The map style or theme changed.
    setPaint(original)
    map.removeFeatureState({ source: PLACES })
    void map
      .getSource<GeoJSONSource>(PLAY)
      ?.setData({ type: 'FeatureCollection', features: [] })
  }
}
