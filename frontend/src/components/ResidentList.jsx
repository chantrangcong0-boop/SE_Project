import { Icon } from './Icon.jsx'

export function ResidentList({ residents }) {
  if (residents.length === 0) {
    return (
      <div className="residents-empty" aria-live="polite">
        <span className="state-icon">
          <Icon name="users" size={25} />
        </span>
        <div>
          <h3>Căn hộ chưa có cư dân</h3>
          <p>Thông tin căn hộ vẫn tồn tại, nhưng chưa có cư dân nào được liên kết.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="resident-list">
      {residents.map((resident, index) => (
        <article className="resident-row" key={resident.id}>
          <span className="resident-avatar" aria-hidden="true">
            {resident.fullName.trim().charAt(0).toUpperCase()}
          </span>
          <div className="resident-name">
            <span>Cư dân {String(index + 1).padStart(2, '0')}</span>
            <strong>{resident.fullName}</strong>
          </div>
          <div className="resident-id">
            <span>Mã cư dân</span>
            <strong>#{resident.id}</strong>
          </div>
        </article>
      ))}
    </div>
  )
}
