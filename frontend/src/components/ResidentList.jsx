import { useRef, useState, useEffect } from 'react'
import { Icon } from './Icon.jsx'
import { errorPresentation } from '../api/errorPresentation.js'

const emptyForm = {
  fullName: '',
  phone: '',
  isHead: false,
  movedOutOn: '',
}

export function ResidentList({
  residents,
  apartmentId,
  dataSource,
  canManage = false,
  onChanged,
}) {
  const [editor, setEditor] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(null)

  useEffect(() => () => pending.current?.abort(), [])

  const activeResidents = residents.filter(
    (resident) => resident.status !== 'MOVED_OUT',
  )

  const movedOutResidents = residents.filter(
    (resident) => resident.status === 'MOVED_OUT',
  )

  const writable = canManage &&
    typeof dataSource?.createResident === 'function' &&
    typeof dataSource?.updateResident === 'function' &&
    typeof dataSource?.moveOutResident === 'function'

  function openEditor(mode, resident = null) {
    setError('')
    setForm({
      fullName: resident?.fullName ?? '',
      phone: resident?.phone ?? '',
      isHead: resident?.isHead ?? false,
      movedOutOn: '',
    })
    setEditor({ mode, resident })
  }

  function closeEditor() {
    if (pending.current) return

    setEditor(null)
    setError('')
    setForm(emptyForm)
  }

  function changeField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }))
  }

  async function saveResident(event) {
    event.preventDefault()

    if (!writable || !editor || pending.current) return

    const { mode, resident } = editor

    if (mode !== 'move-out' && !form.fullName.trim()) {
      setError('Vui lòng nhập họ tên cư dân.')
      return
    }

    if (mode === 'move-out' && !form.movedOutOn) {
      setError('Vui lòng chọn ngày chuyển đi.')
      return
    }

    const controller = new AbortController()
    pending.current = controller

    setSaving(true)
    setError('')

    const options = { signal: controller.signal }

    try {
      if (mode === 'create') {
        await dataSource.createResident(
          apartmentId,
          {
            fullName: form.fullName.trim(),
            phone: form.phone.trim() || null,
            isHead: form.isHead,
          },
          options,
        )
      } else if (mode === 'edit') {
        await dataSource.updateResident(
          resident.id,
          {
            fullName: form.fullName.trim(),
            phone: form.phone.trim() || null,
            isHead: form.isHead,
          },
          options,
        )
      } else if (mode === 'head') {
        await dataSource.updateResident(
          resident.id,
          { isHead: form.isHead },
          options,
        )
      } else if (mode === 'move-out') {
        await dataSource.moveOutResident(
          resident.id,
          { movedOutOn: form.movedOutOn },
          options,
        )
      }

      if (controller.signal.aborted) return

      setEditor(null)
      setForm(emptyForm)
      onChanged?.()
    } catch (caught) {
      if (controller.signal.aborted) return

      if (caught.code === 'ACTIVE_HEAD_EXISTS') {
        setError(
          'Căn hộ đã có chủ hộ đang ở. Hãy bỏ chủ hộ cũ trước.',
        )
      } else if (
        caught.code === 'RESIDENT_ALREADY_MOVED_OUT'
      ) {
        setError('Cư dân này đã chuyển đi.')
      } else {
        setError(errorPresentation(caught).message)
      }
    } finally {
      pending.current = null

      if (!controller.signal.aborted) {
        setSaving(false)
      }
    }
  }

  function renderResidents(items, movedOut = false) {
    if (items.length === 0) {
      return (
        <p>
          {movedOut
            ? 'Chưa có cư dân chuyển đi.'
            : 'Không có cư dân đang ở.'}
        </p>
      )
    }

    return (
      <ul className="resident-list" role="list">
        {items.map((resident) => (
          <li className="resident-row" key={resident.id}>
            <span
              className="resident-avatar"
              aria-hidden="true"
            >
              {resident.fullName.trim()
                .charAt(0).toUpperCase()}
            </span>

            <div>
              <strong className="resident-name">
                {resident.fullName}
              </strong>

              {resident.isHead && (
                <p>
                  <strong>
                    {movedOut
                      ? 'Chủ hộ trước đây'
                      : 'Chủ hộ'}
                  </strong>
                </p>
              )}

              {resident.phone && (
                <p>SĐT: {resident.phone}</p>
              )}

              {movedOut && (
                <p>
                  Ngày chuyển đi: {resident.movedOutOn}
                </p>
              )}

              <span className="resident-id">
                #{resident.id}
              </span>

              {writable && !movedOut && (
                <div className="apartment-actions">
                  <button
                    className="button button--secondary"
                    type="button"
                    disabled={saving || Boolean(editor)}
                    onClick={() =>
                      openEditor('edit', resident)
                    }
                  >
                    Sửa
                  </button>

                  <button
                    className="button button--secondary"
                    type="button"
                    disabled={saving || Boolean(editor)}
                    onClick={() =>
                      openEditor('head', resident)
                    }
                  >
                    {resident.isHead
                      ? 'Bỏ chủ hộ'
                      : 'Đặt chủ hộ'}
                  </button>

                  <button
                    className="button button--danger"
                    type="button"
                    disabled={saving || Boolean(editor)}
                    onClick={() =>
                      openEditor('move-out', resident)
                    }
                  >
                    Chuyển đi
                  </button>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <>
      {writable && (
        <button
          type="button"
          className="button button--primary"
          disabled={saving || Boolean(editor)}
          onClick={() => openEditor('create')}
        >
          + Thêm cư dân
        </button>
      )}

      {editor && writable && (
        <form
          className="content-card apartment-editor"
          onSubmit={saveResident}
        >
          <h3>
            {{
              create: 'Thêm cư dân',
              edit: 'Sửa thông tin cư dân',
              head: 'Thay đổi chủ hộ',
              'move-out': 'Đánh dấu chuyển đi',
            }[editor.mode]}
          </h3>

          {(editor.mode === 'create' ||
            editor.mode === 'edit') && (
            <>
              <label>
                Họ và tên
                <input
                  value={form.fullName}
                  maxLength={120}
                  required
                  disabled={saving}
                  onChange={(event) =>
                    changeField(
                      'fullName',
                      event.target.value,
                    )
                  }
                />
              </label>

              <label>
                Số điện thoại
                <input
                  type="tel"
                  value={form.phone}
                  maxLength={20}
                  disabled={saving}
                  onChange={(event) =>
                    changeField(
                      'phone',
                      event.target.value,
                    )
                  }
                />
              </label>
            </>
          )}

          {editor.mode !== 'move-out' && (
            <label>
              <input
                type="checkbox"
                checked={form.isHead}
                disabled={saving}
                onChange={(event) =>
                  changeField(
                    'isHead',
                    event.target.checked,
                  )
                }
              />
              Là chủ hộ
            </label>
          )}

          {editor.mode === 'move-out' && (
            <>
              <p>{editor.resident.fullName}</p>

              <label>
                Ngày chuyển đi
                <input
                  type="date"
                  required
                  value={form.movedOutOn}
                  disabled={saving}
                  onChange={(event) =>
                    changeField(
                      'movedOutOn',
                      event.target.value,
                    )
                  }
                />
              </label>

              <p>
                Thông tin cư dân vẫn được lưu
                trong lịch sử căn hộ.
              </p>
            </>
          )}

          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}

          <div className="apartment-actions">
            <button
              className="button button--primary"
              type="submit"
              disabled={saving}
            >
              {saving ? 'Đang lưu…' : 'Xác nhận'}
            </button>

            <button
              className="button button--secondary"
              type="button"
              disabled={saving}
              onClick={closeEditor}
            >
              Hủy
            </button>
          </div>
        </form>
      )}

      {residents.length === 0 ? (
        <div className="residents-empty" aria-live="polite">
          <span className="state-icon">
            <Icon name="users" size={25} />
          </span>
          <h3>Căn hộ chưa có cư dân</h3>
        </div>
      ) : (
        <>
          <h3>Đang ở ({activeResidents.length})</h3>
          {renderResidents(activeResidents)}

          <h3>Đã chuyển đi ({movedOutResidents.length})</h3>
          {renderResidents(movedOutResidents, true)}
        </>
      )}
    </>
  )
}