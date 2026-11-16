export function normalizeApartmentCode(value) {
  return String(value ?? '').trim().toUpperCase()
}
