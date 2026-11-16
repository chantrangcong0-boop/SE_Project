import { Icon } from './Icon.jsx'

export function ApartmentSearch({ value, onChange, onSubmit, onClear, isLoading }) {
  return (
    <form className="search-panel" onSubmit={onSubmit} role="search">
      <div className="search-copy">
        <span className="search-icon" aria-hidden="true">
          <Icon name="search" size={21} />
        </span>
        <div>
          <h2>Tìm kiếm căn hộ</h2>
          <p>Nhập chính xác mã căn hộ, ví dụ A101.</p>
        </div>
      </div>

      <div className="search-controls">
        <div className="input-group">
          <label htmlFor="apartment-code">Mã căn hộ</label>
          <div className="input-wrap">
            <Icon name="search" size={18} />
            <input
              id="apartment-code"
              name="apartmentCode"
              type="search"
              autoComplete="off"
              placeholder="Nhập mã căn hộ"
              value={value}
              onChange={(event) => onChange(event.target.value)}
            />
          </div>
        </div>

        <button className="button button--primary search-button" type="submit" disabled={isLoading}>
          <Icon name="search" size={17} />
          Tìm kiếm
        </button>

        <button
          className="button button--secondary clear-button"
          type="button"
          onClick={onClear}
          disabled={!value && isLoading}
        >
          <Icon name="x" size={17} />
          Xóa lọc
        </button>
      </div>

      <p className="search-hint">
        Quy tắc tạm thời: bỏ khoảng trắng đầu/cuối, không phân biệt chữ hoa/thường và so
        khớp chính xác theo QRY-02.
      </p>
    </form>
  )
}
