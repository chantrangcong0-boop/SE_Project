import { ApiError } from './auth.js'
import { normalizeApartmentCode } from '../data/normalizeApartmentCode.js'

const basePath = '/api/v1/apartments'
const residentBasePath = '/api/v1/residents'

function invalidResponse() {
  return new ApiError(502, { code: 'INVALID_RESPONSE' })
}

function apartmentDto(value) {
  if (!value || !Number.isSafeInteger(value.id) || value.id <= 0 ||
      typeof value.code !== 'string' || !value.code.trim() ||
      typeof value.areaM2 !== 'number' ||
      !Number.isFinite(value.areaM2) || value.areaM2 <= 0 ||
      !Number.isSafeInteger(value.version) || value.version < 0) {
    throw invalidResponse()
  }

  return {
    id: value.id,
    code: value.code,
    areaM2: value.areaM2,
    version: value.version,
  }
}

const isoDay = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
const optional = (value, valid) => value === undefined || value === null || valid(value)

// HT3.13: các trường nhân khẩu có thể vắng ở dữ liệu mẫu cũ; khi có phải đúng kiểu.
function residentProfile(value) {
  if (!optional(value.gender, (item) => ['MALE', 'FEMALE', 'OTHER'].includes(item)) ||
      !optional(value.dateOfBirth, isoDay) ||
      !optional(value.idNumber, (item) => typeof item === 'string' && /^\d{4}$/.test(item)) ||
      !optional(value.relationship, (item) => typeof item === 'string') ||
      !optional(value.movedInOn, isoDay)) {
    throw invalidResponse()
  }
  return {
    gender: value.gender ?? null,
    dateOfBirth: value.dateOfBirth ?? null,
    idNumber: value.idNumber ?? null,
    relationship: value.relationship ?? null,
    movedInOn: value.movedInOn ?? null,
  }
}

function residentDto(value) {
  if (!value ||
      !Number.isSafeInteger(value.id) || value.id <= 0 ||
      !Number.isSafeInteger(value.apartmentId) ||
      value.apartmentId <= 0 ||
      typeof value.fullName !== 'string' ||
      !value.fullName.trim() ||
      (value.phone !== null && typeof value.phone !== 'string') ||
      typeof value.isHead !== 'boolean' ||
      !['ACTIVE', 'MOVED_OUT'].includes(value.status) ||
      (value.status === 'ACTIVE' && value.movedOutOn !== null) ||
      (value.status === 'MOVED_OUT' &&
        (typeof value.movedOutOn !== 'string' ||
         !/^\d{4}-\d{2}-\d{2}$/.test(value.movedOutOn))) ||
      !Number.isSafeInteger(value.version) || value.version < 0) {
    throw invalidResponse()
  }

  return {
    id: value.id,
    apartmentId: value.apartmentId,
    fullName: value.fullName,
    phone: value.phone,
    isHead: value.isHead,
    status: value.status,
    movedOutOn: value.movedOutOn,
    ...residentProfile(value),
    version: value.version,
  }
}

function arrayDto(value, mapper) {
  if (!Array.isArray(value)) throw invalidResponse()
  return value.map(mapper)
}

function idPath(id) {
  if (!Number.isSafeInteger(Number(id)) || Number(id) <= 0) {
    throw new ApiError(400, {
      code: 'VALIDATION_ERROR',
      field: 'apartmentId',
    })
  }

  return basePath + '/' + encodeURIComponent(id)
}

function residentPath(id) {
  if (!Number.isSafeInteger(Number(id)) || Number(id) <= 0) {
    throw new ApiError(400, {
      code: 'VALIDATION_ERROR',
      field: 'residentId',
    })
  }

  return residentBasePath + '/' + encodeURIComponent(id)
}

function jsonWrite(method, value, options) {
  return {
    ...options,
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  }
}

export function createApartmentApiAdapter(request) {
  if (typeof request !== 'function') {
    throw new TypeError('Cần request có xác thực từ T6.')
  }

  return {
    async listApartments(options = {}) {
      return arrayDto(
        await request(basePath, options),
        apartmentDto,
      )
    },

    async searchApartments(code, options = {}) {
      const normalizedCode = normalizeApartmentCode(code)

      const path = normalizedCode
        ? basePath + '?code=' + encodeURIComponent(normalizedCode)
        : basePath

      const apartments = arrayDto(await request(path, options), apartmentDto)
      return normalizedCode
        ? apartments.filter((apartment) => normalizeApartmentCode(apartment.code) === normalizedCode)
        : apartments
    },

    async getApartmentById(id, options = {}) {
      try {
        const apartment = apartmentDto(
          await request(idPath(id), options),
        )

        if (apartment.id !== Number(id)) throw invalidResponse()

        return apartment
      } catch (error) {
        if (error.status === 404 &&
            error.code === 'APARTMENT_NOT_FOUND') {
          return null
        }

        throw error
      }
    },

    async getResidentsByApartmentId(id, options = {}) {
      return arrayDto(
        await request(idPath(id) + '/residents', options),
        (value) => {
          const resident = residentDto(value)

          if (resident.apartmentId !== Number(id)) {
            throw invalidResponse()
          }

          return resident
        },
      )
    },

    async createResident(apartmentId, value, options = {}) {
      const resident = residentDto(
        await request(
          idPath(apartmentId) + '/residents',
          jsonWrite('POST', value, options),
        ),
      )

      if (resident.apartmentId !== Number(apartmentId)) {
        throw invalidResponse()
      }

      return resident
    },

    async updateResident(id, value, options = {}) {
      const resident = residentDto(
        await request(
          residentPath(id),
          jsonWrite('PATCH', value, options),
        ),
      )

      if (resident.id !== Number(id)) {
        throw invalidResponse()
      }

      return resident
    },

    async moveOutResident(id, value, options = {}) {
      const resident = residentDto(
        await request(
          residentPath(id) + '/move-out',
          jsonWrite('POST', value, options),
        ),
      )

      if (resident.id !== Number(id) ||
          resident.status !== 'MOVED_OUT') {
        throw invalidResponse()
      }

      return resident
    },

    async createApartment(value, options = {}) {
      return apartmentDto(
        await request(basePath, jsonWrite('POST', value, options)),
      )
    },

    async updateApartment(id, value, options = {}) {
      const apartment = apartmentDto(
        await request(
          idPath(id),
          jsonWrite('PATCH', value, options),
        ),
      )

      if (apartment.id !== Number(id)) {
        throw invalidResponse()
      }

      return apartment
    },

    async deleteApartment(id, options = {}) {
      await request(
        idPath(id),
        { ...options, method: 'DELETE' },
      )
    },
  }
}
