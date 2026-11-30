import { useEffect, useRef, useState } from 'react'
import { Icon } from '../components/Icon.jsx'
import { errorPresentation } from '../api/errorPresentation.js'
import { validateLogin } from '../auth/loginValidation.js'

export function LoginPage({ session, onLogin, dark, toggleTheme }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const usernameRef = useRef(null)
  const passwordRef = useRef(null)
  const submitting = useRef(false)
  const failedField = useRef(null)
  const pending = session.status === 'authenticating'

  useEffect(() => {
    if (pending) return
    if (failure) {
      const target = failedField.current === 'username' ? usernameRef : passwordRef
      target.current?.focus()
    } else if (session.notice) {
      usernameRef.current?.focus()
    }
  }, [pending, failure, session.notice])

  async function submit(event) {
    event.preventDefault()
    if (submitting.current) return
    const validation = validateLogin(username, password)
    setErrors(validation)
    setFailure(null)
    if (Object.keys(validation).length) {
      ;(validation.username ? usernameRef : passwordRef).current?.focus()
      return
    }
    submitting.current = true
    try {
      await onLogin(username.trim(), password)
    } catch (error) {
      failedField.current = error.field
      const presentation = errorPresentation(error, { login: true })
      setFailure(presentation)
      if (error.status === 400 && ['username', 'password'].includes(error.field)) {
        setErrors({ [error.field]: error.field === 'username' ? 'Vui lòng kiểm tra tài khoản (tối đa 64 ký tự).' : 'Vui lòng nhập mật khẩu hợp lệ.' })
      }
      if (error.status === 401) setPassword('')
    } finally {
      submitting.current = false
    }
  }

  return (
    <main className="login-shell">
      <section className="login-intro" aria-label="An Cư">
        <a className="login-brand" href="?"><span className="brand-mark"><Icon name="building" size={23} /></span><strong>An Cư</strong></a>
        <div className="login-story">
          <p className="eyebrow">Không gian quản lý</p>
          <p className="login-story-title">Vận hành<br />chung cư An Cư</p>
          <p>Hồ sơ căn hộ, kỳ thu và khoản phải thu của chung cư.</p>
        </div>
      </section>
      <section className="login-form-area" aria-labelledby="login-title">
        <button className="icon-button login-theme" type="button" onClick={toggleTheme}
          aria-label={dark ? 'Dùng giao diện sáng' : 'Dùng giao diện tối'}>
          <Icon name={dark ? 'sun' : 'moon'} size={19} />
        </button>
        <div className="login-card">
          <span className="login-lock"><Icon name="user" size={24} /></span>
          <h1 id="login-title">Đăng nhập vào An Cư</h1>
          <p className="login-description">Đăng nhập bằng tài khoản được cấp để truy cập hệ thống quản lý An Cư.</p>
          {session.notice && <p className="login-notice" role="status">{session.notice}</p>}
          {failure && <div className="login-error" role="alert"><Icon name="alert" size={19} /><div><strong>{failure.title}</strong><p>{failure.message}</p></div></div>}
          <form onSubmit={submit} noValidate aria-busy={pending}>
            <div className="input-group">
              <label htmlFor="username">Tài khoản</label>
              <input ref={usernameRef} id="username" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required value={username} onChange={(e) => setUsername(e.target.value)} disabled={pending} aria-invalid={!!errors.username} aria-describedby={errors.username ? 'username-error' : undefined} />
              {errors.username && <span className="field-error" id="username-error">{errors.username}</span>}
            </div>
            <div className="input-group">
              <label htmlFor="password">Mật khẩu</label>
              <div className="password-wrap">
                <input ref={passwordRef} id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} disabled={pending} aria-invalid={!!errors.password} aria-describedby={errors.password ? 'password-error' : undefined} />
                <button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} disabled={pending} aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={showPassword}>{showPassword ? 'Ẩn' : 'Hiện'}</button>
              </div>
              {errors.password && <span className="field-error" id="password-error">{errors.password}</span>}
            </div>
            <button className="button button--primary login-submit" disabled={pending} type="submit">{pending ? 'Đang đăng nhập…' : 'Đăng nhập'}<Icon name="chevronRight" size={18} /></button>
            <span className="sr-only" role="status">{pending ? 'Đang xác thực tài khoản' : ''}</span>
          </form>
          <p className="login-footnote"><Icon name="info" size={16} />Phiên chỉ được giữ trong bộ nhớ. Tải lại trang sẽ yêu cầu đăng nhập lại.</p>
        </div>
      </section>
    </main>
  )
}
