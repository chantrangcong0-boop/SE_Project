import { useRef, useState, useEffect } from 'react'
import { Icon } from './Icon.jsx'
import { errorPresentation } from '../api/errorPresentation.js'
import { StaleDataNotice } from './StaleDataNotice.jsx'
import { isStaleData, useStaleReload } from './staleData.js'
import {
  MIN_DATE_OF_BIRTH,
  editIdNumberHint,
  maskedIdNumber,
  residentEditPatch,
  residentProfilePayload,
  residentReloadSummary,
  validateResidentDates,
  validateResidentIdNumber,
} from './residentProfileForm.js'

const todayVn = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())

const emptyForm = {
  fullName: '',
  phone: '',
  isHead: false,
  movedOutOn: '',
  gender: '',
  dateOfBirth: '',
  idNumber: '',
  relationship: '',
  movedInOn: '',
}

// HT3.13: hồ sơ nhân khẩu.
const genderLabels = { MALE: 'Nam', FEMALE: 'Nữ', OTHER: 'Khác' }

function dayLabel(value) {
  return value ? value.split('-').reverse().join('/') : ''
}

export function ResidentList({
  residents,
  apartmentId,
  dataSource,
  canManage = false,
  onChanged,
  onReloadResidents,
}) {
  const [editor, setEditor] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  // QĐ-V2-07 · E-06: giữ version lúc mở form; chỉ cập nhật khi người dùng bấm "Tải lại dữ liệu mới".
  const [version, setVersion] = useState(undefined)
  const [stale, setStale] = useState(false)
  const [reloadedNote, setReloadedNote] = useState('')
  const [residentUnavailable, setResidentUnavailable] = useState(false)
  const pending = useRef(null)
  const editorRef = useRef(null)

  useEffect(() => {
    editorRef.current = editor
  }, [editor])

  const staleReload = useStaleReload(
    (signal) => onReloadResidents(signal),
    (freshResidents) => {
      const current = editorRef.current
      if (!current?.resident) return
      const fresh = freshResidents.find((item) => item.id === current.resident.id) ?? null
      const summary = residentReloadSummary(fresh, current.mode === 'head' ? form.isHead : undefined)
      if (fresh) {
        setVersion(fresh.version)
        setEditor((active) => (active?.resident?.id === fresh.id
          ? { ...active, resident: fresh }
          : active))
      }
      setStale(false)
      setResidentUnavailable(!summary.available)
      setReloadedNote(summary.message)
    },
  )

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
    setStale(false)
    setReloadedNote('')
    setResidentUnavailable(false)
    setVersion(resident?.version)
    setForm({
      fullName: resident?.fullName ?? '',
      phone: resident?.phone ?? '',
      // F-14: nút Đặt/Bỏ chủ hộ mở form với trạng thái muốn đổi thành, không phải trạng thái hiện tại.
      isHead: mode === 'head' ? !resident.isHead : resident?.isHead ?? false,
      movedOutOn: '',
      gender: resident?.gender ?? '',
      dateOfBirth: resident?.dateOfBirth ?? '',
      idNumber: '',
      relationship: resident?.relationship ?? '',
      movedInOn: '',
    })
    setEditor({ mode, resident })
  }

  function closeEditor() {
    if (pending.current) return

    setEditor(null)
    setError('')
    setStale(false)
    setReloadedNote('')
    setResidentUnavailable(false)
    setVersion(undefined)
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

    if (!writable || !editor || pending.current || stale || residentUnavailable) return

    const { mode, resident } = editor

    if (mode !== 'move-out' && !form.fullName.trim()) {
      setError('Vui lòng nhập họ tên cư dân.')
      return
    }

    if (mode === 'create' || mode === 'edit') {
      const idError = validateResidentIdNumber(form.idNumber)
      if (idError) {
        setError(idError)
        return
      }
    }

    const dateError = validateResidentDates(form, mode, resident, todayVn())
    if (dateError) {
      setError(dateError)
      return
    }

    const editPatch = mode === 'edit' ? residentEditPatch(form, resident) : null
    if (mode === 'edit' && Object.keys(editPatch).length === 0) {
      setError('Chưa có thông tin nào thay đổi.')
      return
    }

    const controller = new AbortController()
    pending.current = controller

    setSaving(true)
    setError('')
    setStale(false)
    setReloadedNote('')

    const options = { signal: controller.signal }

    try {
      if (mode === 'create') {
        await dataSource.createResident(
          apartmentId,
          {
            fullName: form.fullName.trim(),
            phone: form.phone.trim() || null,
            isHead: form.isHead,
            ...residentProfilePayload(form, 'create'),
            movedInOn: form.movedInOn || null,
          },
          options,
        )
      } else if (mode === 'edit') {
        await dataSource.updateResident(
          resident.id,
          { ...editPatch, version },
          options,
        )
      } else if (mode === 'head') {
        await dataSource.updateResident(
          resident.id,
          { isHead: form.isHead, version },
          options,
        )
      } else if (mode === 'move-out') {
        await dataSource.moveOutResident(
          resident.id,
          { movedOutOn: form.movedOutOn, version },
          options,
        )
      }

      if (controller.signal.aborted) return

      setEditor(null)
      setVersion(undefined)
      setForm(emptyForm)
      onChanged?.()
    } catch (caught) {
      if (controller.signal.aborted) return

      if (isStaleData(caught) && onReloadResidents) {
        setStale(true)
      } else if (caught.code === 'ACTIVE_HEAD_EXISTS') {
        setError(
          'Căn hộ đã có chủ hộ đang ở. Hãy bỏ chủ hộ cũ trước.',
        )
      } else if (caught.code === 'ID_NUMBER_EXISTS') {
        setError('Số CCCD đã thuộc một cư dân đang ở.')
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
        <p className="card-empty">
          {movedOut
            ? 'Chưa có cư dân chuyển đi.'
            : 'Không có cư dân đang ở.'}
        </p>
      )
    }

    return (
      <ul className="resident-list" role="list">
        {items.map((resident) => {
          const profile = [
            genderLabels[resident.gender],
            resident.dateOfBirth &&
              'Sinh ' + dayLabel(resident.dateOfBirth),
            resident.relationship,
            resident.phone && 'SĐT: ' + resident.phone,
          ].filter(Boolean).join(' · ')

          const timeline = [
            resident.idNumber &&
              'CCCD: ' + maskedIdNumber(resident.idNumber),
            resident.movedInOn &&
              'Chuyển đến: ' + dayLabel(resident.movedInOn),
            movedOut && resident.movedOutOn &&
              'Chuyển đi: ' + dayLabel(resident.movedOutOn),
          ].filter(Boolean).join(' · ')

          return (
          <li
            className={'resident-row' + (movedOut ? ' resident-row--moved-out' : '')}
            key={resident.id}
          >
            <span
              className="resident-avatar"
              aria-hidden="true"
            >
              {resident.fullName.trim()
                .charAt(0).toUpperCase()}
            </span>

            <div className="resident-main">
              <div className="resident-title">
                <strong className="resident-name">
                  {resident.fullName}
                </strong>

                {resident.isHead && (
                  <span className="resident-badge">
                    {movedOut
                      ? 'Chủ hộ trước đây'
                      : 'Chủ hộ'}
                  </span>
                )}

                <span className="resident-id">
                  #{resident.id}
                </span>
              </div>

              {profile && (
                <p className="resident-meta">{profile}</p>
              )}

              {timeline && (
                <p className="resident-meta">{timeline}</p>
              )}
            </div>

              {writable && !movedOut && (
                <div className="apartment-actions resident-actions">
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
          </li>
          )
        })}
      </ul>
    )
  }

  const today = todayVn()

  return (
    <>
      <div className="card-header section-heading">
        <span className="section-icon"><Icon name="users" size={19} /></span>
        <h2 id="residents-title">Danh sách cư dân</h2>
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
      </div>

      {editor && writable && (
        <form
          className="resident-form"
          onSubmit={saveResident}
        >
          <h3>
            {{
              create: 'Thêm cư dân',
              edit: 'Sửa thông tin cư dân',
              head: form.isHead ? 'Đặt chủ hộ' : 'Bỏ chủ hộ',
              'move-out': 'Đánh dấu chuyển đi',
            }[editor.mode]}
          </h3>

          {(editor.mode === 'create' ||
            editor.mode === 'edit') && (
            <div className="resident-form-grid">
              <label>
                Họ và tên
                <input
                  value={form.fullName}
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
                  disabled={saving}
                  onChange={(event) =>
                    changeField(
                      'phone',
                      event.target.value,
                    )
                  }
                />
              </label>

              <label>
                Giới tính
                <select
                  value={form.gender}
                  disabled={saving}
                  onChange={(event) =>
                    changeField('gender', event.target.value)
                  }
                >
                  <option value="">Chưa khai</option>
                  {Object.entries(genderLabels).map(
                    ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ),
                  )}
                </select>
              </label>

              <label>
                Ngày sinh
                <input
                  type="date"
                  min={MIN_DATE_OF_BIRTH}
                  max={today}
                  value={form.dateOfBirth}
                  disabled={saving}
                  onChange={(event) =>
                    changeField('dateOfBirth', event.target.value)
                  }
                />
              </label>

              <label>
                Số CCCD (12 chữ số)
                <input
                  inputMode="numeric"
                  value={form.idNumber}
                  disabled={saving}
                  onChange={(event) =>
                    changeField('idNumber', event.target.value)
                  }
                />
                {editor.mode === 'edit' && editor.resident?.idNumber && (
                  <span className="resident-meta">
                    {editIdNumberHint(editor.resident.idNumber)}
                  </span>
                )}
              </label>

              <label>
                Quan hệ với chủ hộ
                <input
                  value={form.relationship}
                  placeholder="Ví dụ: Vợ, Con, Bố"
                  disabled={saving}
                  onChange={(event) =>
                    changeField('relationship', event.target.value)
                  }
                />
              </label>

              {editor.mode === 'create' && (
                <label>
                  Ngày chuyển đến (mặc định hôm nay)
                  <input
                    type="date"
                    max={today}
                    value={form.movedInOn}
                    disabled={saving}
                    onChange={(event) =>
                      changeField('movedInOn', event.target.value)
                    }
                  />
                </label>
              )}
            </div>
          )}

          {editor.mode === 'head' && (
            <p className="resident-form-subject">
              {editor.resident.fullName} #{editor.resident.id}
            </p>
          )}

          {(editor.mode === 'create' ||
            editor.mode === 'edit') && (
            <label className="resident-checkbox">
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
              <p className="resident-form-subject">{editor.resident.fullName}</p>

              <label className="resident-form-field">
                Ngày chuyển đi
                <input
                  type="date"
                  required
                  min={editor.resident.movedInOn || undefined}
                  max={today}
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

          {stale && (
            <StaleDataNotice
              onReload={staleReload.reload}
              reloading={staleReload.reloading}
              failed={staleReload.failed}
            />
          )}

          {reloadedNote && (
            <p className="billing-notice stale-notice" role="status">
              {reloadedNote}
            </p>
          )}

          <div className="apartment-actions">
            <button
              className="button button--primary"
              type="submit"
              disabled={saving || stale || residentUnavailable}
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
          <h3 className="residents-group-title">Đang ở ({activeResidents.length})</h3>
          {renderResidents(activeResidents)}

          <h3 className="residents-group-title">Đã chuyển đi ({movedOutResidents.length})</h3>
          {renderResidents(movedOutResidents, true)}
        </>
      )}
    </>
  )
}