import { expect, it } from 'vitest'
import { facing } from './traveller'

it('mirrors ground characters to face their direction', () => {
  expect(facing('moto', 5, 1)).toBe('scaleX(-1)')
  expect(facing('foot', -5, 1)).toBe('none')
})

it('turns the plane, which is drawn pointing up and right', () => {
  expect(facing('flight', 1, -1)).toBe('rotate(0deg)')
  expect(facing('flight', 1, 0)).toBe('rotate(45deg)')
  expect(facing('flight', 0, 1)).toBe('rotate(135deg)')
})
