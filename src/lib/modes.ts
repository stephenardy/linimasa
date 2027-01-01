import type { Mode } from './types'

const GROUPS: Record<string, Mode> = {
  MOTORCYCLING: 'moto',
  IN_PASSENGER_VEHICLE: 'vehicle',
  IN_VEHICLE: 'vehicle',
  IN_ROAD_VEHICLE: 'vehicle',
  IN_RAIL_VEHICLE: 'vehicle',
  IN_TAXI: 'vehicle',
  IN_BUS: 'vehicle',
  IN_TRAIN: 'vehicle',
  IN_SUBWAY: 'vehicle',
  IN_TRAM: 'vehicle',
  IN_FERRY: 'vehicle',
  WALKING: 'foot',
  HIKING: 'foot',
  RUNNING: 'foot',
  CYCLING: 'foot',
  FLYING: 'flight',
}

const ACTIVITY_NAMES: Record<string, string> = {
  MOTORCYCLING: 'Motorcycle',
  IN_PASSENGER_VEHICLE: 'Car',
  WALKING: 'Walk',
  HIKING: 'Hike',
  RUNNING: 'Run',
  CYCLING: 'Bike ride',
  FLYING: 'Flight',
  UNKNOWN: 'Movement',
  UNKNOWN_ACTIVITY_TYPE: 'Movement',
}

export const MODES: Mode[] = ['moto', 'vehicle', 'foot', 'flight', 'other']

export const MODE_LABELS: Record<Mode, string> = {
  moto: 'Motorcycle',
  vehicle: 'Car & transit',
  foot: 'Foot & bike',
  flight: 'Flight',
  other: 'Unknown',
}

export const modeOf = (activity: string): Mode => GROUPS[activity] ?? 'other'

/** IN_SUBWAY -> "Subway" for types without an explicit name. */
export function activityName(activity: string): string {
  const known = ACTIVITY_NAMES[activity]
  if (known) return known
  const words = activity.replace(/^IN_/, '').replaceAll('_', ' ').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}
