import type { Mode } from './types'

/** Drawn here because emoji fonts show the superhero standing or as a portrait. */
const FLYING_MAN = `<svg viewBox="0 0 44 26" width="46" fill="none" stroke-linecap="round">
  <path d="M15 9C23 3 32 6 42 2c-3 6-1 9-4 14-7-3-15-2-22-2z" fill="#e0343a"/>
  <path d="M25 15l10 3M24 17l9 5" stroke="#1d4fa8" stroke-width="4"/>
  <path d="M36 18.500l3 1M34 22.500l3 1.500" stroke="#e0343a" stroke-width="4"/>
  <path d="M16 13l8 2.500" stroke="#2f74dd" stroke-width="8"/>
  <path d="M14 14L6 15" stroke="#2f74dd" stroke-width="3.500"/>
  <circle cx="3.500" cy="15.300" r="2.300" fill="#f2b98a"/>
  <circle cx="11" cy="8" r="4.500" fill="#f2b98a"/>
  <path d="M7.500 6C8 2 15 1.500 16 7c0 2-.6 3-1.500 4 0-3-2-5-7-5z" fill="#3a2a20"/>
</svg>`

const CHARACTERS: Record<Mode, string> = {
  moto: '🏍️',
  vehicle: '🚗',
  foot: '🚶',
  flight: '✈️',
  other: FLYING_MAN,
}

/**
 * CSS transform that points a character along a screen direction (y grows downwards).
 * The plane emoji is drawn pointing up and to the right, so it turns freely. The
 * others are side views facing left, so they are only mirrored and stay upright.
 */
export function facing(mode: Mode, dx: number, dy: number): string {
  if (mode === 'flight') return `rotate(${Math.round((Math.atan2(dy, dx) * 180) / Math.PI + 45)}deg)`
  return dx > 0 ? 'scaleX(-1)' : 'none'
}

/** The character that moves along the route. The map positions `element`; we turn its child. */
export function createTraveller() {
  const element = document.createElement('div')
  const character = document.createElement('span')
  element.className = 'traveller'
  element.setAttribute('aria-hidden', 'true')
  element.append(character)

  let shown: Mode | null = null

  return {
    element,
    update(mode: Mode, dx: number, dy: number) {
      if (shown !== mode) {
        shown = mode
        character.innerHTML = CHARACTERS[mode] // Constants above, never file data.
        character.style.transform = facing(mode, dx, dy)
      }
      // Keep the last direction while standing still.
      if (Math.hypot(dx, dy) > 0.01) character.style.transform = facing(mode, dx, dy)
    },
  }
}
