export class ApiContractNotConfiguredError extends Error {
  constructor(operation) {
    super(
      `Chưa thể thực hiện “${operation}” vì API T7 và contract dữ liệu chưa được cấu hình.`,
    )
    this.name = 'ApiContractNotConfiguredError'
    this.code = 'T7_API_NOT_CONFIGURED'
  }
}

const operationLabels = {
  listApartments: 'lấy danh sách căn hộ',
  searchApartments: 'tìm kiếm căn hộ',
  getApartmentById: 'lấy chi tiết căn hộ',
  getResidentsByApartmentId: 'lấy danh sách cư dân',
}

export function createApartmentApiAdapter(operations = {}) {
  return Object.fromEntries(
    Object.entries(operationLabels).map(([operation, label]) => [
      operation,
      typeof operations[operation] === 'function'
        ? operations[operation]
        : async () => {
            throw new ApiContractNotConfiguredError(label)
          },
    ]),
  )
}
