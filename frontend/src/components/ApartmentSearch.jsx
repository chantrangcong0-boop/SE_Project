import { Icon } from './Icon.jsx'

export function ApartmentSearch({ value, onChange, onSubmit, onClear, isLoading }) {
  return (
    <form className="search-panel" onSubmit={onSubmit} role="search">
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
              aria-describedby="search-hint"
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
          disabled={isLoading}
        >
          <Icon name="x" size={17} />
          Xóa lọc
        </button>
      </div>

      <p className="search-hint" id="search-hint">
        Tìm chính xác mã, ví dụ A101. Không phân biệt hoa/thường; bỏ khoảng trắng đầu và cuối.
      </p>
    </form>
  )
}
