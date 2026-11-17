import { Icon } from './Icon.jsx'

export function ResidentList({ residents }) {
  if (residents.length === 0) {
    return (
      <div className="residents-empty" aria-live="polite">
        <span className="state-icon">
          <Icon name="users" size={25} />
        </span>
        <h3>Căn hộ chưa có cư dân</h3>
      </div>
    )
  }

  return (
    <>
      <div className="resident-list-labels" aria-hidden="true">
        <span>Họ và tên</span>
        <span>Mã cư dân</span>
      </div>
      <ul className="resident-list" role="list">
        {residents.map((resident) => (
          <li className="resident-row" key={resident.id}>
            <span className="resident-avatar" aria-hidden="true">
              {resident.fullName.trim().charAt(0).toUpperCase()}
            </span>
            <strong className="resident-name">{resident.fullName}</strong>
            <span className="resident-id"><span className="sr-only">Mã cư dân </span>#{resident.id}</span>
          </li>
        ))}
      </ul>
    </>
  )
}
