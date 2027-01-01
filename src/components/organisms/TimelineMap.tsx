import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  AttributionControl,
  GeoJSONSource,
  Map as MapLibre,
  NavigationControl,
  Popup,
  ScaleControl,
  setWorkerUrl,
  type LngLatLike,
} from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { useTheme } from '../../hooks/useTheme'
import { formatDayRange, formatDuration } from '../../lib/dates'
import { boundsOf, movesToGeoJSON, placesToGeoJSON } from '../../lib/geojson'
import { dataLayers, mapColors, neutralRoads, PLACE_LAYER, PLACES, PLAY, ROUTE_LAYERS, ROUTES, styleUrl, type Basemap } from '../../lib/mapStyle'
import { animatePlayback } from '../../lib/mapPlayback'
import type { Playback } from '../../lib/playback'
import { placeName, type Entry, type Place } from '../../lib/select'
import type { LngLat, Move, Visit } from '../../lib/types'
import { PlaybackPanel } from '../molecules/PlaybackPanel'
import styles from './TimelineMap.module.css'

setWorkerUrl(workerUrl)

interface Props {
  basemap: Basemap
  visits: Visit[]
  places: Place[]
  playback: Playback
  moves: Move[]
  selected: Entry | null
  /** Changing this re-frames the map around everything in range. */
  fitKey: number
  onOverview: () => void
}

interface PopupText {
  title: string
  dates: string
  detail: string
  mapsUrl?: string
}

const googleMapsUrl = (placeId: string, [lng, lat]: LngLat) => {
  const url = new URL('https://www.google.com/maps/search/?api=1')
  url.searchParams.set('query', `${lat},${lng}`)
  if (!placeId.includes(',')) url.searchParams.set('query_place_id', placeId)
  return url.href
}

function popupContent({ title, dates, detail, mapsUrl }: PopupText) {
  const root = document.createElement('div')
  root.className = 'map-popup'
  const add = (tag: string, text: string) => {
    const element = document.createElement(tag)
    element.textContent = text
    root.append(element)
    return element
  }
  add('strong', dates)
  add('span', title)
  add('span', detail)
  if (mapsUrl) {
    const link = add('a', 'Open in Google Maps') as HTMLAnchorElement
    link.href = mapsUrl
    link.target = '_blank'
    link.rel = 'noreferrer'
  }
  return root
}

/** Only the on/off flag, so the map component does not re-render every frame. */
const useActive = (playback: Playback) =>
  useSyncExternalStore(playback.subscribe, () => playback.getState().active)

export function TimelineMap({ basemap, visits, places, moves, playback, selected, fitKey, onOverview }: Props) {
  const theme = useTheme()
  const active = useActive(playback)
  const container = useRef<HTMLDivElement>(null)
  const camera = useRef<{ center: LngLatLike; zoom: number } | null>(null)
  // Belongs to the loaded map. Reading basemap or theme directly would restart playback
  // on the old map before its replacement has loaded.
  const colors = useRef(mapColors(basemap, theme))
  const [map, setMap] = useState<MapLibre | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let instance: MapLibre
    try {
      instance = new MapLibre({
        container: container.current!,
        style: styleUrl(basemap, theme),
        attributionControl: false,
        ...(camera.current ?? { center: [0, 20], zoom: 1 }),
      })
    } catch {
      setFailed(true) // No WebGL.
      return
    }
    instance.addControl(new AttributionControl({ compact: true }))
    instance.addControl(new NavigationControl({ showCompass: false }), 'top-right')
    instance.addControl(new ScaleControl(), 'bottom-left')

    const tooltip = new Popup({ closeButton: false, closeOnClick: false, offset: 12 })
    const layers = [PLACE_LAYER, ...ROUTE_LAYERS]

    instance.on('load', () => {
      const empty = { type: 'FeatureCollection' as const, features: [] }
      instance.addSource(ROUTES, { type: 'geojson', data: empty })
      instance.addSource(PLACES, { type: 'geojson', data: empty, promoteId: 'placeId' })
      instance.addSource(PLAY, { type: 'geojson', data: empty, lineMetrics: true })
      if (basemap === 'colourful') neutralRoads(instance)
      for (const layer of dataLayers(basemap, theme)) instance.addLayer(layer)

      instance.on('mousemove', (event) => {
        const { x, y } = event.point
        const [feature] = instance.queryRenderedFeatures(
          [
            [x - 4, y - 4],
            [x + 4, y + 4],
          ],
          { layers },
        )
        instance.getCanvas().style.cursor = feature ? 'pointer' : ''
        if (!feature) return void tooltip.remove()
        tooltip
          .setLngLat(event.lngLat)
          .setDOMContent(popupContent(feature.properties as PopupText))
          .addTo(instance)
      })
      instance.on('mouseout', () => tooltip.remove())
      instance.on('click', PLACE_LAYER, (event) => {
        const feature = event.features?.[0]
        if (feature?.geometry.type !== 'Point') return
        const at = feature.geometry.coordinates as LngLat
        tooltip.remove()
        new Popup({ offset: 12 })
          .setLngLat(at)
          .setDOMContent(
            popupContent({
              ...(feature.properties as PopupText),
              mapsUrl: googleMapsUrl(String(feature.properties.placeId), at),
            }),
          )
          .addTo(instance)
      })
      colors.current = mapColors(basemap, theme)
      setMap(instance)
    })

    return () => {
      camera.current = { center: instance.getCenter(), zoom: instance.getZoom() }
      setMap(null)
      instance.remove()
    }
  }, [basemap, theme])

  useEffect(() => {
    void map?.getSource<GeoJSONSource>(ROUTES)?.setData(movesToGeoJSON(moves))
  }, [map, moves])

  useEffect(() => {
    void map?.getSource<GeoJSONSource>(PLACES)?.setData(placesToGeoJSON(places))
  }, [map, places])

  // Re-frame only on commit, not on every step of a drag or a theme change.
  const fitted = useRef(-1)
  useEffect(() => {
    if (!map || fitted.current === fitKey) return
    const bounds = boundsOf([...places.map((p) => p.at), ...moves.flatMap((m) => m.path)])
    if (!bounds) return
    // Leave room for the playback panel at the top.
    const padding = { top: playback.getState().active ? 140 : 80, bottom: 80, left: 80, right: 80 }
    map.fitBounds(bounds, { padding, maxZoom: 15, animate: fitted.current !== -1 })
    fitted.current = fitKey
  }, [map, fitKey, places, moves, playback])

  useEffect(() => {
    if (map && active) return animatePlayback(map, playback, visits, colors.current)
  }, [map, active, playback, visits])

  useEffect(() => {
    if (!map || !selected) return
    const popup = new Popup({ offset: 12, closeOnClick: true })
    const dates = formatDayRange({ from: selected.startDay, to: selected.endDay })
    if (selected.kind === 'visit') {
      map.flyTo({ center: selected.at, zoom: Math.max(map.getZoom(), 15) })
      popup
        .setLngLat(selected.at)
        .setDOMContent(
          popupContent({
            title: placeName(selected.semantic) ?? 'Place',
            dates,
            detail: `Stayed ${formatDuration(selected.end - selected.start)}`,
            mapsUrl: googleMapsUrl(selected.placeId, selected.at),
          }),
        )
        .addTo(map)
    } else {
      const { title, detail } = movesToGeoJSON([selected]).features[0].properties as unknown as PopupText
      map.fitBounds(boundsOf(selected.path)!, { padding: 80, maxZoom: 16 })
      popup
        .setLngLat(selected.path[selected.path.length >> 1])
        .setDOMContent(popupContent({ title, dates, detail }))
        .addTo(map)
    }
    return () => void popup.remove()
  }, [map, selected])

  if (failed) {
    return <p className={styles.failed}>The map needs WebGL, which this browser has turned off.</p>
  }
  return (
    <div className={styles.frame}>
      <div ref={container} className={styles.map} data-basemap={basemap} role="region" aria-label="Map" />
      <PlaybackPanel playback={playback} onOverview={onOverview} />
    </div>
  )
}
