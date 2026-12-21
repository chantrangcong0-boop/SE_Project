import { parseUnitPrice } from '../utils/unitPrice.js'
import { useEffect, useRef, useState } from 'react'
import { billingRequest, billingRoutes, loadBilling, useBillingData, useBillingSave } from '../api/billingApi.js'
import { BillingNotice, DataState, Field } from '../components/BillingFields.jsx'
import { StaleDataNotice } from '../components/StaleDataNotice.jsx'
import { isStaleData, useStaleReload } from '../components/staleData.js'
import { feeFormAfterReload, feeFormValues } from '../components/billingFormReload.js'
import { amountLabel, dateLabel, methodLabel, methodOptions, unit } from '../components/billingPresentation.js'

function useEditorFocus(editor, loading) {
  const trigger = useRef(null)
  const sectionTitle = useRef(null)
  useEffect(() => {
    if (editor || loading || !trigger.current) return
    const target = document.getElementById(trigger.current) ?? sectionTitle.current
    target?.focus()
    trigger.current = null
  }, [editor, loading])
  function rememberTrigger(event) {
    trigger.current = event.currentTarget.id
  }
  return { rememberTrigger, sectionTitle }
}

// QĐ-V2-07: reads the current fee, so a stale form can save again with its new version.
async function currentFee(feeId, signal) {
  const fee = (await loadBilling(billingRoutes.fees, signal)).find((row) => row.id === feeId)
  if (!fee) throw new Error('Không tìm thấy loại phí.')
  return fee
}

function FeeForm({ fee, onSaved, onCancel, onReloaded }) {
  const { save, saving, error, clearError } = useBillingSave()
  const firstField = useRef(null)
  // The fee read when the form opened; it changes only when the user reloads after STALE_DATA.
  const [opened, setOpened] = useState(fee)
  const [form, setForm] = useState(() => feeFormValues(fee))
  const [reloadedNote, setReloadedNote] = useState('')
  const stale = isStaleData(error)
  const staleReload = useStaleReload((signal) => currentFee(fee.id, signal), (fresh) => {
    setForm((current) => feeFormAfterReload(current, opened, fresh))
    setOpened(fresh)
    clearError()
    setReloadedNote(`Đã tải dữ liệu mới: ${fresh.name} · ${methodLabel(fresh.calculationMethod)} · `
      + `${fresh.active ? 'Đang áp dụng' : 'Ngừng áp dụng'}. Ô bạn chưa sửa đã lấy giá trị mới; kiểm tra lại rồi lưu.`)
    onReloaded()
  })
  useEffect(() => { firstField.current?.focus() }, [])
  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  function submit(event) {
    event.preventDefault()
    const code = fee?.code ?? new FormData(event.currentTarget).get('code')
    const payload = {
      code, name: form.name, calculationMethod: form.calculationMethod, active: form.active === 'true',
    }
    if (fee) payload.version = opened.version
    setReloadedNote('')
    save((signal) => billingRequest(fee ? `${billingRoutes.fees}/${fee.id}` : billingRoutes.fees,
      fee ? 'PATCH' : 'POST', payload, signal), onSaved)
  }
  return (
    <form className="billing-form" onSubmit={submit}>
      <h3>{fee ? `Sửa loại phí ${fee.code}` : 'Thêm loại phí'}</h3>
      <fieldset disabled={saving} className="billing-grid">
        <Field label="Mã phí" name="code" error={error}>{(props) =>
          <input {...props} ref={fee ? undefined : firstField} defaultValue={fee?.code} readOnly={!!fee} required />}</Field>
        <Field label="Tên loại phí" name="name" error={error}>{(props) =>
          <input {...props} ref={fee ? firstField : undefined} value={form.name} onChange={change}
            maxLength={120} required />}</Field>
        <Field label="Cách tính" name="calculationMethod" error={error}>{(props) =>
          <select {...props} value={form.calculationMethod} onChange={change}>
            {methodOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>}</Field>
        <Field label="Trạng thái loại phí" name="active" error={error}>{(props) =>
          <select {...props} value={form.active} onChange={change}>
            <option value="true">Đang áp dụng</option><option value="false">Ngừng áp dụng</option>
          </select>}</Field>
      </fieldset>
      {stale ? <StaleDataNotice onReload={staleReload.reload} reloading={staleReload.reloading} failed={staleReload.failed} />
        : error && !['code', 'name', 'calculationMethod', 'active'].includes(error.field) && <BillingNotice error={error} />}
      {reloadedNote && <BillingNotice>{reloadedNote}</BillingNotice>}
      <div className="billing-actions">
        <button className="button button--primary" disabled={saving || stale}>{saving ? 'Đang lưu…' : 'Lưu loại phí'}</button>
        <button className="button button--secondary" type="button" onClick={onCancel} disabled={saving}>Hủy</button>
      </div>
    </form>
  )
}

function RateForm({ rate, path, fee, feeVersion, onSaved, onCancel, onReloaded }) {
  const { save, saving, error, clearError } = useBillingSave()
  const firstField = useRef(null)
  // A price is typed in the unit of the fee shown here, so it is saved with that fee's version (CX-5-01, CX-12-01).
  const [version, setVersion] = useState(feeVersion)
  const [reloadedNote, setReloadedNote] = useState('')
  const stale = isStaleData(error)
  const staleReload = useStaleReload((signal) => currentFee(fee.id, signal), (fresh) => {
    setVersion(fresh.version)
    clearError()
    setReloadedNote(`Đã tải dữ liệu mới: loại phí đang tính ${methodLabel(fresh.calculationMethod).toLowerCase()} `
      + `(${unit(fresh.calculationMethod)}). Xem lại bảng đơn giá rồi lưu.`)
    onReloaded(fresh)
  })
  useEffect(() => { firstField.current?.focus() }, [])
  function submit(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const unitPriceVnd = parseUnitPrice(values.get('unitPriceVnd'))
    if (unitPriceVnd === null) {
      firstField.current.setCustomValidity('Nhập từ 1 đến 999.999.999.999 đồng, ví dụ 30000 hoặc 30.000.')
      firstField.current.reportValidity()
      return
    }
    const payload = {
      unitPriceVnd,
      effectiveFrom: values.get('effectiveFrom'),
      effectiveTo: values.get('effectiveTo') || null,
      version,
    }
    setReloadedNote('')
    save((signal) => billingRequest(rate ? `${path}/${rate.id}` : path, rate ? 'PATCH' : 'POST', payload, signal), onSaved)
  }
  return (
    <form className="billing-form" onSubmit={submit}>
      <h3>{rate ? 'Sửa đơn giá' : 'Thêm đơn giá'}</h3>
      <fieldset disabled={saving} className="billing-grid">
        <Field label={`Đơn giá (${unit(fee.calculationMethod)})`} name="unitPriceVnd" error={error}>{(props) =>
          <input {...props} ref={firstField} type="text" inputMode="numeric" required
            onChange={(event) => event.currentTarget.setCustomValidity('')} defaultValue={rate?.unitPriceVnd} />}</Field>
        <Field label="Ngày bắt đầu hiệu lực" name="effectiveFrom" error={error}>{(props) =>
          <input {...props} type="date" required defaultValue={rate?.effectiveFrom} />}</Field>
        <Field label="Ngày hết hiệu lực (không bao gồm)" name="effectiveTo" error={error}>{(props) =>
          <input {...props} type="date" defaultValue={rate?.effectiveTo ?? ''} />}</Field>
      </fieldset>
      {stale ? <StaleDataNotice onReload={staleReload.reload} reloading={staleReload.reloading} failed={staleReload.failed} />
        : error && !['unitPriceVnd', 'effectiveFrom', 'effectiveTo'].includes(error.field) && <BillingNotice error={error} />}
      {reloadedNote && <BillingNotice>{reloadedNote}</BillingNotice>}
      <div className="billing-actions">
        <button className="button button--primary" disabled={saving || stale}>{saving ? 'Đang lưu…' : 'Lưu đơn giá'}</button>
        <button className="button button--secondary" type="button" onClick={onCancel} disabled={saving}>Hủy</button>
      </div>
    </form>
  )
}

function Rates({ fee, canWrite, onFeeChanged }) {
  const path = `${billingRoutes.fees}/${fee.id}/rates`
  const rates = useBillingData(path)
  const [editor, setEditor] = useState(null)
  // Saving a price raises the fee's version; keep the newest one for the next form opened here.
  const [savedVersion, setFeeVersion] = useState(fee.version)
  const feeVersion = Math.max(savedVersion, fee.version)
  const [notice, setNotice] = useState('')
  const { rememberTrigger, sectionTitle } = useEditorFocus(editor, rates.loading)
  function openEditor(event, rate = {}) {
    rememberTrigger(event)
    setEditor(rate)
    setNotice('')
  }
  return (
    <section className="content-card">
      <div className="card-header">
        <div><h2 ref={sectionTitle} tabIndex={-1}>Đơn giá · {fee.code}</h2><p>{fee.name}</p></div>
        {canWrite && !editor && !rates.loading && <button id="add-fee-rate" className="button button--primary" type="button"
          onClick={(event) => openEditor(event)}>Thêm đơn giá</button>}
      </div>
      {notice && <BillingNotice>{notice}</BillingNotice>}
      {editor && <RateForm key={editor.id ?? 'new'} rate={editor.id ? editor : null} fee={fee} path={path}
        feeVersion={feeVersion}
        onCancel={() => setEditor(null)} onReloaded={(fresh) => {
          setFeeVersion(fresh.version); rates.reload(); onFeeChanged()
        }} onSaved={(saved) => {
          setFeeVersion(saved.feeVersion); setEditor(null); setNotice('Đã lưu đơn giá.'); rates.reload(); onFeeChanged()
        }} />}
      <DataState resource={rates} loading="Đang tải đơn giá…" empty="Loại phí chưa có đơn giá.">{(rows) => (
        <div className="table-scroll"><table className="data-table billing-table">
          <thead><tr><th scope="col">Đơn giá</th><th scope="col">Hiệu lực từ</th><th scope="col">Đến trước</th>{canWrite && <th scope="col">Thao tác</th>}</tr></thead>
          <tbody>{rows.map((rate) => <tr key={rate.id}>
            <td>{amountLabel(rate.unitPriceVnd)} {unit(fee.calculationMethod)}</td>
            <td>{dateLabel(rate.effectiveFrom)}</td><td>{dateLabel(rate.effectiveTo)}</td>
            {canWrite && <td><button id={`edit-fee-rate-${rate.id}`} className="button button--secondary" type="button" disabled={!!editor}
              onClick={(event) => openEditor(event, rate)}>Sửa đơn giá</button></td>}
          </tr>)}</tbody>
        </table></div>
      )}</DataState>
    </section>
  )
}

export function BillingConfigPage({ role }) {
  const canWrite = role === 'BQL'
  // keepPrevious: reloading after a save must not unmount the open rate list or form.
  const fees = useBillingData(billingRoutes.fees, { keepPrevious: true })
  const [selectedId, setSelectedId] = useState(null)
  const [editor, setEditor] = useState(null)
  const [notice, setNotice] = useState('')
  const selected = fees.data?.find((fee) => fee.id === selectedId)
  const { rememberTrigger, sectionTitle } = useEditorFocus(editor, fees.loading)
  function openEditor(event, fee = {}) {
    rememberTrigger(event)
    setEditor(fee)
    setNotice('')
  }
  return (
    <div className="page-container billing-page">
      <header className="page-heading"><div><h1>Danh mục phí</h1><p className="page-description">Loại phí và đơn giá theo thời gian hiệu lực.</p></div></header>
      <section className="content-card">
        <div className="card-header"><h2 ref={sectionTitle} tabIndex={-1}>Loại phí</h2>
          {canWrite && !editor && !fees.loading && <button id="add-fee-type" className="button button--primary" type="button"
            onClick={(event) => openEditor(event)}>Thêm loại phí</button>}
        </div>
        {notice && <BillingNotice>{notice}</BillingNotice>}
        {editor && <FeeForm key={editor.id ?? 'new'} fee={editor.id ? editor : null}
          onReloaded={fees.reload}
          onCancel={() => setEditor(null)} onSaved={(fee) => {
            setSelectedId(fee.id); setEditor(null); setNotice('Đã lưu loại phí.'); fees.reload()
          }} />}
        <DataState resource={fees} loading="Đang tải danh mục phí…" empty="Chưa có loại phí.">{(rows) => (
          <div className="table-scroll"><table className="data-table billing-table">
            <thead><tr><th scope="col">Mã phí</th><th scope="col">Tên loại phí</th><th scope="col">Cách tính</th>
              <th scope="col">Đơn vị</th><th scope="col">Trạng thái</th><th scope="col">Thao tác</th></tr></thead>
            <tbody>{rows.map((fee) => <tr key={fee.id}>
              <th scope="row">{fee.code}</th><td>{fee.name}</td><td>{methodLabel(fee.calculationMethod)}</td>
              <td>{unit(fee.calculationMethod)}</td><td><span className={`billing-status billing-status--${fee.active ? 'active' : 'closed'}`}>
                {fee.active ? 'Đang áp dụng' : 'Ngừng áp dụng'}
              </span></td>
              <td><div className="billing-actions">
                <button className="button button--secondary" type="button" aria-pressed={selectedId === fee.id}
                  onClick={() => setSelectedId(fee.id)}>Xem đơn giá</button>
                {canWrite && <button id={`edit-fee-type-${fee.id}`} className="button button--secondary" type="button" disabled={!!editor}
                  onClick={(event) => openEditor(event, fee)}>Sửa loại phí</button>}
              </div></td>
            </tr>)}</tbody>
          </table></div>
        )}</DataState>
      </section>
      {selected && <Rates key={selected.id} fee={selected} canWrite={canWrite} onFeeChanged={fees.reload} />}
    </div>
  )
}
