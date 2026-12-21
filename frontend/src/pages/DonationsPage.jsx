import { useEffect, useRef, useState } from 'react'
import { campaignWindowNotice, donationApi, isDonationOutcomeUnknown, isDonationRecorded } from '../api/donationApi.js'
import { ApiError } from '../api/auth.js'
import { billingRoutes, useBillingData } from '../api/billingApi.js'
import { BillingNotice, Field } from '../components/BillingFields.jsx'
import { dateLabel, money, vietnamTime } from '../components/billingPresentation.js'
import './DonationsPage.css'

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())

function useLoad(load, key, onLoaded) {
  const [state, setState] = useState({ loading: true, data: null, error: null })
  const [revision, setRevision] = useState(0)
  const loader = useRef(load)
  const onLoad = useRef(onLoaded)
  const request = useRef(null)
  useEffect(() => { loader.current = load; onLoad.current = onLoaded })
  useEffect(() => {
    const controller = new AbortController()
    request.current = controller
    loader.current(controller.signal).then((data) => {
      if (!controller.signal.aborted) {
        setState({ loading: false, data, error: null })
        onLoad.current?.(data)
      }
    }, (error) => {
      if (!controller.signal.aborted) setState((previous) => ({ loading: false, data: previous.data, error }))
    })
    return () => controller.abort()
  }, [key, revision])
  return { ...state, updateData: (update) => setState((previous) => ({ ...previous, data: update(previous.data) })), reload: () => {
    request.current?.abort()
    setState((previous) => ({ ...previous, loading: true, error: null }))
    setRevision((value) => value + 1)
  } }
}

function CampaignForm({ api, onSaved, onCancel, onOutcomeUnknown, refreshing }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState('')
  return (
    <form className="billing-form" aria-label="Tạo đợt đóng góp" onSubmit={async (event) => {
      event.preventDefault()
      if (busy || refreshing) return
      setBusy(true)
      setError(null)
      setNotice('')
      try {
        onSaved(await api.createCampaign(Object.fromEntries(new FormData(event.currentTarget))))
      } catch (failure) {
        setError(failure)
        if (isDonationOutcomeUnknown(failure)) {
          setNotice('Chưa rõ đợt đã được tạo hay chưa. Hãy kiểm tra danh sách bên dưới trước khi gửi lại.')
          onOutcomeUnknown()
        }
      } finally {
        setBusy(false)
      }
    }}>
      <fieldset className="billing-grid" disabled={busy || refreshing}>
        <Field label="Mã đợt" name="code" error={error}>{(props) => <input {...props} required />}</Field>
        <Field label="Tên đợt" name="name" error={error}>{(props) => <input {...props} required />}</Field>
        <Field label="Bắt đầu" name="startsOn" error={error}>{(props) =>
          <input {...props} type="date" required defaultValue={today()} />}</Field>
        <Field label="Kết thúc (không bắt buộc)" name="endsOn" error={error}>{(props) => <input {...props} type="date" />}</Field>
        <Field label="Mô tả" name="description" error={error}>{(props) => <input {...props} maxLength={1000} />}</Field>
      </fieldset>
      {error && <BillingNotice error={error} />}
      {notice && <BillingNotice>{notice}</BillingNotice>}
      <div className="billing-actions">
        <button className="button button--primary" disabled={busy || refreshing}>{busy ? 'Đang lưu…' : 'Tạo đợt'}</button>
        <button className="button button--secondary" type="button" disabled={busy} onClick={onCancel}>Hủy</button>
      </div>
    </form>
  )
}

function DonationForm({ onRecord, busy, failure, disabled }) {
  const apartments = useBillingData(billingRoutes.apartments)
  const error = isDonationRecorded(failure) ? null : failure
  if (apartments.loading) return <BillingNotice>Đang tải danh sách căn hộ…</BillingNotice>
  if (apartments.error) {
    return (
      <BillingNotice error={apartments.error} onRetry={apartments.reload}>
        Không thể tải danh sách căn hộ để ghi nhận đóng góp.
      </BillingNotice>
    )
  }
  if (!apartments.data?.length) return <BillingNotice>Chưa có căn hộ để ghi nhận đóng góp.</BillingNotice>
  return (
    <form className="billing-form" aria-label="Ghi nhận đóng góp" onSubmit={(event) => {
      event.preventDefault()
      onRecord(event.currentTarget)
    }}>
      <fieldset className="billing-grid" disabled={busy || disabled}>
        <Field label="Căn hộ" name="apartmentId" error={error}>{(props) => <select {...props} required>
          {apartments.data.map((row) => <option key={row.id} value={row.id}>{row.code}</option>)}</select>}</Field>
        <Field label="Số tiền (đồng)" name="amountVndExact" error={error}>{(props) =>
          <input {...props} required inputMode="numeric" placeholder="500000" />}</Field>
        <Field label="Hình thức" name="paymentMethod" error={error}>{(props) => <select {...props} defaultValue="CASH">
          <option value="CASH">Tiền mặt</option><option value="TRANSFER">Chuyển khoản</option></select>}</Field>
        <Field label="Người đóng (không bắt buộc)" name="contributorName" error={error}>{(props) =>
          <input {...props} maxLength={120} />}</Field>
        <Field label="Ghi chú" name="note" error={error}>{(props) => <input {...props} maxLength={1000} />}</Field>
      </fieldset>
      {error && <BillingNotice error={error} />}
      {isDonationRecorded(failure) && <BillingNotice>Khoản này đã được ghi nhận ở lần gửi trước, không ghi thêm.</BillingNotice>}
      {error && isDonationOutcomeUnknown(error) &&
        <BillingNotice>Chưa rõ đã ghi được chưa. Xem danh sách bên dưới. Nếu gửi lại, hãy giữ nguyên nội dung để tránh ghi trùng.</BillingNotice>}
      <div className="billing-actions">
        <button className="button button--primary" disabled={busy || disabled}>{busy ? 'Đang lưu…' : 'Ghi nhận'}</button>
      </div>
    </form>
  )
}

function CampaignDetail({ api, campaign, role, pendingWrites, onChanged, onLoaded }) {
  const [action, setAction] = useState(null)
  const recording = action === 'record'
  const closing = action === 'close'
  const [recordFailure, setRecordFailure] = useState(null)
  const [error, setError] = useState(null)
  const [closeOutcomeUnknown, setCloseOutcomeUnknown] = useState(false)

  function showCloseFailure(failure) {
    if (failure?.code === 'CAMPAIGN_CLOSED') return
    if (isDonationOutcomeUnknown(failure)) setCloseOutcomeUnknown(true)
    else setError(failure)
  }

  const detail = useLoad(async (signal) => {
    // A previous detail may still be saving. Read both snapshots only after that write settles.
    const pending = pendingWrites.current.get(campaign.id)
    if (pending) {
      setAction(pending.kind)
      try {
        await pending.request
      } catch (failure) {
        signal.throwIfAborted()
        if (pending.kind === 'close') showCloseFailure(failure)
        else setRecordFailure(failure)
      }
      signal.throwIfAborted()
      setAction(null)
    }
    const [campaigns, donations] = await Promise.all([api.campaigns(signal), api.donations(campaign.id, signal)])
    const current = campaigns.find((row) => row.id === campaign.id)
    if (!current) throw new ApiError(404, { code: 'CAMPAIGN_NOT_FOUND', message: 'Không tìm thấy đợt đóng góp.' })
    // Use the same donation rows for the detail summary and its row in the campaign list.
    const summary = { ...current, donationCount: donations.length,
      apartmentCount: new Set(donations.map((row) => row.apartmentId)).size,
      totalVndExact: donations.reduce((sum, row) => sum + BigInt(row.amountVndExact), 0n).toString() }
    return { campaign: summary, donations }
  }, campaign.id, (data) => onLoaded(data.campaign))
  const current = detail.data?.campaign
  const rows = detail.data?.donations ?? []
  const ready = !!current && !detail.loading && !detail.error
  const windowNotice = current?.status === 'OPEN' ? campaignWindowNotice(current, today()) : ''
  function refresh() {
    setError(null)
    detail.reload()
    onChanged()
  }
  async function trackWrite(kind, request) {
    setAction(kind)
    pendingWrites.current.set(campaign.id, { kind, request })
    try {
      await request
    } finally {
      pendingWrites.current.delete(campaign.id)
      setAction(null)
    }
  }
  async function closeCampaign() {
    if (!ready || closing || pendingWrites.current.has(campaign.id)) return
    if (!window.confirm(`Kết thúc đợt ${campaign.code}? Sau đó không ghi nhận thêm được.`)) return
    setError(null)
    setCloseOutcomeUnknown(false)
    try {
      await trackWrite('close', api.closeCampaign(campaign.id))
    } catch (failure) {
      showCloseFailure(failure)
      if (failure?.code !== 'CAMPAIGN_CLOSED' && !isDonationOutcomeUnknown(failure)) return
    }
    refresh()
  }
  async function record(form) {
    if (!ready || recording || pendingWrites.current.has(campaign.id)) return
    setRecordFailure(null)
    try {
      await trackWrite('record', api.record(campaign.id, Object.fromEntries(new FormData(form))))
      form.reset()
      refresh()
    } catch (failure) {
      setRecordFailure(failure)
      if (isDonationRecorded(failure)) form.reset()
      if (isDonationRecorded(failure) || isDonationOutcomeUnknown(failure) || failure?.code === 'CAMPAIGN_CLOSED') refresh()
    }
  }
  return (
    <section className="content-card" aria-labelledby="campaign-detail-title">
      <div className="card-header"><div>
        <h2 id="campaign-detail-title">{campaign.code} · {campaign.name}</h2>
        {ready && <p>{dateLabel(current.startsOn)} → {current.endsOn ? dateLabel(current.endsOn) : 'chưa định'} ·
          {' '}{current.donationCount} khoản · {current.apartmentCount} căn · {money(current.totalVndExact)}</p>}
      </div>
      <div className="billing-actions">
      <button className="button button--secondary" type="button" disabled={detail.loading || closing || recording}
        onClick={refresh}>Tải lại</button>
      {role === 'BQL' && ready && current.status === 'OPEN' && <button className="button button--secondary" type="button"
        disabled={closing} onClick={closeCampaign}>Kết thúc đợt</button>}</div></div>
      {error && <BillingNotice error={error} />}
      {closeOutcomeUnknown && !(ready && current.status === 'CLOSED') &&
        <BillingNotice>Chưa rõ kết quả yêu cầu kết thúc đợt. Hãy kiểm tra trạng thái mới trước khi thử lại.</BillingNotice>}
      {ready && current.status === 'CLOSED' &&
        <BillingNotice>Đợt đóng góp đã kết thúc, không thể ghi nhận thêm.</BillingNotice>}
      {ready && windowNotice && <BillingNotice>{windowNotice}</BillingNotice>}
      {role === 'ACCOUNTANT' && current?.status === 'OPEN' &&
        <DonationForm onRecord={record} busy={recording} failure={recordFailure} disabled={!ready || !!windowNotice} />}
      {detail.error ? <BillingNotice error={detail.error} onRetry={refresh} />
        : detail.loading && closing ? <BillingNotice>Đang kết thúc đợt…</BillingNotice>
        : detail.loading && recording ? <BillingNotice>Đang ghi nhận đóng góp…</BillingNotice>
        : detail.loading ? <BillingNotice>Đang tải chi tiết đợt đóng góp…</BillingNotice>
        : rows.length === 0 ? <BillingNotice>Chưa có khoản đóng góp.</BillingNotice>
        : <div className="table-scroll"><table className="data-table billing-table">
          <thead><tr><th scope="col">Căn hộ</th><th scope="col">Số tiền</th><th scope="col">Hình thức</th>
            <th scope="col">Người đóng</th><th scope="col">Thời điểm (giờ Việt Nam)</th></tr></thead>
          <tbody>{rows.map((row) => <tr key={row.id}><th scope="row">{row.apartmentCode}</th>
            <td className="billing-money">{money(row.amountVndExact)}</td>
            <td>{row.paymentMethod === 'CASH' ? 'Tiền mặt' : 'Chuyển khoản'}</td>
            <td>{row.contributorName ?? ''}</td><td>{vietnamTime(row.recordedAt)}</td></tr>)}</tbody>
        </table></div>}
    </section>
  )
}

// HT3.16: đợt đóng góp tự nguyện. BQL mở và kết thúc đợt, kế toán ghi nhận khoản đóng góp.
export function DonationsPage({ role, api = donationApi }) {
  const campaigns = useLoad((signal) => api.campaigns(signal), api)
  const pendingWrites = useRef(new Map())
  const [creating, setCreating] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [selectedSummary, setSelectedSummary] = useState(null)
  function selectCampaign(id) {
    if (id === selectedId) return
    // Only the current detail can override a fresh list response, even on a quick A → B → A.
    setSelectedSummary(null)
    setSelectedId(id)
  }
  // A separate list refresh may finish later. Keep the selected row on the displayed detail's summary.
  const listedCampaigns = campaigns.data?.map((row) => row.id === selectedId && selectedSummary?.id === row.id
    ? selectedSummary : row)
  const selected = listedCampaigns?.find((row) => row.id === selectedId)
  return (
    <div className="page-container billing-page">
      <header className="page-heading"><div><h1>Quỹ đóng góp</h1>
        <p className="page-description">Các đợt đóng góp tự nguyện, không bắt buộc như phí dịch vụ.</p></div></header>
      <section className="content-card">
        <div className="card-header"><h2>Danh sách đợt</h2>
          {role === 'BQL' && !creating && <button className="button button--primary" type="button"
            onClick={() => setCreating(true)}>Tạo đợt</button>}</div>
        {creating && <CampaignForm api={api} refreshing={campaigns.loading} onOutcomeUnknown={campaigns.reload}
          onCancel={() => setCreating(false)} onSaved={(row) => {
          setCreating(false)
          selectCampaign(row.id)
          campaigns.reload()
        }} />}
        {campaigns.error ? <BillingNotice error={campaigns.error} onRetry={campaigns.reload} />
          : campaigns.loading ? <BillingNotice>Đang tải…</BillingNotice>
          : listedCampaigns.length === 0 ? <BillingNotice>Chưa có đợt đóng góp.</BillingNotice>
          : <div className="table-scroll"><table className="data-table billing-table">
            <thead><tr><th scope="col">Mã</th><th scope="col">Tên</th><th scope="col">Trạng thái</th>
              <th scope="col">Đã thu</th><th scope="col">Thao tác</th></tr></thead>
            <tbody>{listedCampaigns.map((row) => <tr key={row.id}><th scope="row">{row.code}</th><td>{row.name}</td>
              <td><span className={`billing-status billing-status--${row.status === 'OPEN' ? 'active' : 'closed'}`}>
                {row.status === 'OPEN' ? 'Đang mở' : 'Đã kết thúc'}</span></td>
              <td className="billing-money">{money(row.totalVndExact)}</td>
              <td><button className="button button--secondary" type="button" aria-pressed={row.id === selectedId}
                onClick={() => selectCampaign(row.id)}>Xem chi tiết</button></td></tr>)}</tbody>
          </table></div>}
      </section>
      {selected && <CampaignDetail key={selected.id} api={api} campaign={selected} role={role} pendingWrites={pendingWrites}
        onLoaded={(summary) => {
          setSelectedSummary(summary)
          campaigns.updateData((rows) => rows?.map((row) => row.id === summary.id ? summary : row))
        }}
        onChanged={campaigns.reload} />}
    </div>
  )
}
