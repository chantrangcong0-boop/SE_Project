import { ApiError } from './auth.js'
import { authSession } from '../auth/authSession.js'

// HT3.14: phương tiện theo căn hộ (docs/sprint-3/bluemoon-api.md).
export const vehicleTypes = { MOTORBIKE: 'Xe máy', CAR: 'Ô tô', BICYCLE: 'Xe đạp' }

const id = (value) => Number.isSafeInteger(value) && value > 0
const day = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
export const vehicleToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
export const normalizeVehiclePlate = (value) => typeof value === 'string'
  ? value.trim().toUpperCase().replace(/\s+/g, '-')
  : value

function invalid() {
  return new ApiError(502, { code: 'INVALID_RESPONSE' })
}

export function parseVehicle(row) {
  if (!row || !id(row.id) || !id(row.apartmentId) || !Object.hasOwn(vehicleTypes, row.vehicleType)
    || !(row.plateNumber === null ? row.vehicleType === 'BICYCLE' : typeof row.plateNumber === 'string' && row.plateNumber)
    || !(row.description === null || typeof row.description === 'string')
    || !day(row.registeredOn)
    || !((row.status === 'ACTIVE' && row.removedOn === null) || (row.status === 'REMOVED' && day(row.removedOn)))) {
    throw invalid()
  }
  return row
}

function positive(value, field) {
  if (!id(Number(value))) throw new ApiError(400, { code: 'VALIDATION_ERROR', field, message: 'ID không hợp lệ.' })
  return Number(value)
}

function rejectFutureDay(value, field, label) {
  if (day(value) && value > vehicleToday()) {
    throw new ApiError(400, { code: 'VALIDATION_ERROR', field, message: `${label} không được sau hôm nay.` })
  }
}

export function createVehicleApi(request = (...args) => authSession.request(...args)) {
  const write = (path, body) => request(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  return {
    async list(apartmentId, signal) {
      const rows = await request(`/api/v1/apartments/${positive(apartmentId, 'apartmentId')}/vehicles`, { signal })
      if (!Array.isArray(rows)) throw invalid()
      return rows.map((row) => {
        const vehicle = parseVehicle(row)
        if (vehicle.apartmentId !== Number(apartmentId)) throw invalid()
        return vehicle
      })
    },
    async register(apartmentId, { vehicleType, plateNumber, description, registeredOn }) {
      rejectFutureDay(registeredOn, 'registeredOn', 'Ngày đăng ký')
      const vehicle = parseVehicle(await write(`/api/v1/apartments/${positive(apartmentId, 'apartmentId')}/vehicles`, {
        vehicleType, plateNumber: normalizeVehiclePlate(plateNumber) || null, description: description?.trim() || null,
        registeredOn: registeredOn || null,
      }))
      if (vehicle.apartmentId !== Number(apartmentId) || vehicle.status !== 'ACTIVE') throw invalid()
      return vehicle
    },
    async remove(vehicleId, removedOn) {
      rejectFutureDay(removedOn, 'removedOn', 'Ngày thôi gửi')
      const vehicle = parseVehicle(await write(`/api/v1/vehicles/${positive(vehicleId, 'vehicleId')}/remove`, { removedOn }))
      if (vehicle.id !== Number(vehicleId) || vehicle.status !== 'REMOVED') throw invalid()
      return vehicle
    },
  }
}

export const vehicleApi = createVehicleApi()
