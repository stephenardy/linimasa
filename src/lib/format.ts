const whole = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 })
const oneDecimal = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 })

export const formatCount = (value: number) => whole.format(value)

export function formatKm(meters: number): string {
  if (meters < 1000) return `${whole.format(meters)} m`
  const km = meters / 1000
  return `${(km < 100 ? oneDecimal : whole).format(km)} km`
}
