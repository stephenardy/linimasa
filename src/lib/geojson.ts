import type { FeatureCollection, LineString, Point } from 'geojson'
import { formatDayRange, formatDuration } from './dates'
import { formatKm } from './format'
import { activityName } from './modes'
import type { Place } from './select'
import type { LngLat, Move } from './types'

export function movesToGeoJSON(moves: Move[]): FeatureCollection<LineString> {
  return {
    type: 'FeatureCollection',
    features: moves.map((move) => ({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: move.path },
      properties: {
        id: move.id,
        mode: move.mode,
        title: activityName(move.activity),
        dates: formatDayRange({ from: move.startDay, to: move.endDay }),
        detail: `${formatKm(move.meters)} in ${formatDuration(move.end - move.start)}`,
      },
    })),
  }
}

export function placesToGeoJSON(places: Place[]): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: places.map((place) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: place.at },
      properties: {
        placeId: place.placeId,
        title: place.name ?? 'Place',
        label: place.name ? `${place.name}\n${place.dates}` : place.dates,
        dates: place.dates,
        detail: `${formatDuration(place.duration)} spent here`,
        visits: place.visits,
      },
    })),
  }
}

export function boundsOf(points: LngLat[]): [LngLat, LngLat] | null {
  if (!points.length) return null
  let [west, south] = points[0]
  let [east, north] = points[0]
  for (const [lng, lat] of points) {
    west = Math.min(west, lng)
    east = Math.max(east, lng)
    south = Math.min(south, lat)
    north = Math.max(north, lat)
  }
  return [
    [west, south],
    [east, north],
  ]
}
