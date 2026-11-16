import { Icon } from './Icon.jsx'

const areaFormatter = new Intl.NumberFormat('vi-VN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function ApartmentTable({ apartments, onOpenApartment }) {
  return (
    <div className="table-scroll">
      <table className="data-table">
        <caption className="sr-only">Danh sách căn hộ</caption>
        <thead>
          <tr>
            <th scope="col">Mã căn hộ</th>
            <th scope="col">Diện tích</th>
            <th scope="col">Mã hồ sơ</th>
            <th className="align-right" scope="col">
              Thao tác
            </th>
          </tr>
        </thead>
        <tbody>
          {apartments.map((apartment) => (
            <tr key={apartment.id}>
              <td data-label="Mã căn hộ">
                <div className="apartment-code-cell">
                  <span className="apartment-avatar" aria-hidden="true">
                    <Icon name="building" size={19} />
                  </span>
                  <div>
                    <strong>{apartment.code}</strong>
                    <span>Căn hộ chung cư</span>
                  </div>
                </div>
              </td>
              <td data-label="Diện tích">
                <strong className="area-value">{areaFormatter.format(apartment.areaM2)} m²</strong>
              </td>
              <td data-label="Mã hồ sơ">
                <span className="record-id">#{apartment.id}</span>
              </td>
              <td className="align-right" data-label="Thao tác">
                <button
                  className="detail-link"
                  type="button"
                  onClick={() => onOpenApartment(apartment.id)}
                  aria-label={`Xem chi tiết căn hộ ${apartment.code}`}
                >
                  Xem chi tiết
                  <Icon name="chevronRight" size={17} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
