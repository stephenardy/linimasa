import type { ExpressionSpecification, LayerSpecification, Map as MapLibre } from 'maplibre-gl'

/** OpenFreeMap: free OpenStreetMap vector tiles, no API key. */
const STYLE_URL = {
  light: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/dark',
  colourful: 'https://tiles.openfreemap.org/styles/liberty',
}

export type Theme = 'light' | 'dark'

/** Plain follows the app theme. Colourful shows greenery and towns, and is always light. */
export const BASEMAPS = ['plain', 'colourful'] as const
export type Basemap = (typeof BASEMAPS)[number]

export const styleUrl = (basemap: Basemap, theme: Theme) =>
  STYLE_URL[basemap === 'colourful' ? 'colourful' : theme]

const COLORS = {
  light: { moto: '#257de0', vehicle: '#f47230', foot: '#00b894', flight: '#191919', other: '#8a9097', ink: '#191919', surface: '#ffffff' },
  dark: { moto: '#338ced', vehicle: '#e76624', foot: '#00a888', flight: '#efefef', other: '#858b91', ink: '#efefef', surface: '#191919' },
}

export const mapColors = (basemap: Basemap, theme: Theme) =>
  COLORS[basemap === 'colourful' ? 'light' : theme]

export const ROUTES = 'routes'
export const PLACES = 'places'
/** The route being drawn during playback. */
export const PLAY = 'play'
export const PLAY_LAYER = 'play-line'
export const ROUTE_LAYERS = ['routes-line', 'routes-flight']
/** Only present on the colourful map. */
export const ROUTE_CASING = 'routes-casing'
export const PLACE_LAYER = 'places-dot'

/**
 * Liberty draws main roads orange, which reads as a "Car & transit" route.
 * White roads with a soft edge leave colour to the land and to the routes.
 */
export function neutralRoads(map: MapLibre) {
  for (const layer of map.getStyle().layers) {
    if (layer.type !== 'line' || layer['source-layer'] !== 'transportation') continue
    if (!/motorway|trunk|primary|secondary|link/.test(layer.id)) continue
    map.setPaintProperty(layer.id, 'line-color', layer.id.includes('casing') ? '#cbc5bb' : '#ffffff')
  }
}

/** Shows only the first `fraction` of a line. */
export const revealed = (color: string, fraction: number): ExpressionSpecification => [
  'step',
  ['line-progress'],
  color,
  fraction,
  'transparent',
]

export function dataLayers(basemap: Basemap, theme: Theme): LayerSpecification[] {
  const c = mapColors(basemap, theme)
  const labelPaint = { 'text-color': c.ink, 'text-halo-color': c.surface, 'text-halo-width': 1.8 }
  const routeColor: ExpressionSpecification = [
    'match', ['get', 'mode'],
    'moto', c.moto, 'vehicle', c.vehicle, 'foot', c.foot, 'flight', c.flight, c.other,
  ]
  // Separates routes, green ones above all, from the coloured land below.
  const casing: LayerSpecification = {
    id: ROUTE_CASING,
    type: 'line',
    source: ROUTES,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': c.surface,
      'line-width': ['interpolate', ['linear'], ['zoom'], 5, 3.5, 14, 7],
      'line-opacity': 0.8,
    },
  }
  return [
    ...(basemap === 'colourful' ? [casing] : []),
    {
      id: 'routes-line',
      type: 'line',
      source: ROUTES,
      filter: ['!=', ['get', 'mode'], 'flight'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': routeColor,
        'line-width': ['interpolate', ['linear'], ['zoom'], 5, 1.5, 14, 3.5],
        'line-opacity': 0.75,
      },
    },
    {
      id: 'routes-flight',
      type: 'line',
      source: ROUTES,
      filter: ['==', ['get', 'mode'], 'flight'],
      paint: { 'line-color': c.flight, 'line-width': 1.5, 'line-dasharray': [4, 3], 'line-opacity': 0.7 },
    },
    {
      id: PLAY_LAYER,
      type: 'line',
      source: PLAY,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-gradient': revealed('transparent', 0), 'line-width': 4.5 },
    },
    {
      id: 'routes-date',
      type: 'symbol',
      source: ROUTES,
      minzoom: 11,
      layout: {
        'symbol-placement': 'line-center',
        'text-field': ['get', 'dates'],
        'text-font': ['Noto Sans Regular'],
        'text-size': 11,
        'text-offset': [0, -0.9],
      },
      paint: labelPaint,
    },
    {
      id: PLACE_LAYER,
      type: 'circle',
      source: PLACES,
      layout: { 'circle-sort-key': ['-', 0, ['get', 'visits']] },
      paint: {
        'circle-color': c.ink,
        'circle-radius': ['interpolate', ['linear'], ['sqrt', ['get', 'visits']], 1, 4.5, 20, 15],
        'circle-opacity': 0.85,
        'circle-stroke-color': c.surface,
        'circle-stroke-width': 2,
      },
    },
    {
      id: 'places-date',
      type: 'symbol',
      source: PLACES,
      layout: {
        // Places visited most win when labels compete for room.
        'symbol-sort-key': ['-', 0, ['get', 'visits']],
        'text-field': ['get', 'label'],
        'text-font': ['Noto Sans Bold'],
        'text-size': 12,
        'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
        'text-radial-offset': 1.1,
        'text-justify': 'auto',
        'text-max-width': 14,
      },
      paint: labelPaint,
    },
  ]
}
