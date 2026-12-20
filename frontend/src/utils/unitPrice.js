import { parseVndInput } from './vndInput.js'

export function parseUnitPrice(input) {
  const digits = parseVndInput(input)
  if (digits === null) return null
  const price = Number(digits)
  return price >= 1 && price <= 999999999999 ? price : null
}
