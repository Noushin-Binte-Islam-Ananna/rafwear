import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { errorCode } from '../services/api.js'
import { EMAIL_RE, PHONE_RE, usePageTitle } from '../utils/helpers.js'

function useErrText() {
  const { t } = useLanguage()
  return (e) => { const c = errorCode(e); const k = `errors.${c}`; return t(k) === k ? t('errors.SERVER_ERROR') : t(k) }
}

export function Login({ admin = false }) {
  const { t } = useLanguage()
  const { user, login, logout } = useAuth()
  const navigate = useNavigate()
  const from = useLocation().state?.from || (admin ? '/admin' : '/account')
  const errText = useErrText()
  const [f, setF] = useState({ identifier: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  usePageTitle(t('auth.login'))

  if (user && (!admin || user.role === 'admin')) return <Navigate to={from} replace />

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    if (!f.identifier.trim() || !f.password) { setError(t('validation.required')); return }
    setBusy(true); setError('')
    try {
      const u = await login(f.identifier.trim(), f.password)
      if (admin && u.role !== 'admin') { await logout(); setError(t('errors.INVALID_CREDENTIALS')); setBusy(false); return }
      navigate(from, { replace: true })
    } catch (err) { setError(errText(err)); setBusy(false) }
  }

  return (
    <div className="container-page max-w-md py-16">
      <h1 className="text-xl font-bold sm:text-2xl">{admin ? 'Admin login' : t('auth.login')}</h1>
      <form onSubmit={submit} noValidate className="mt-8 space-y-5">
        <div><label htmlFor="identifier" className="label">{t('auth.identifier')}</label><input id="identifier" autoComplete="username" className="input" value={f.identifier} onChange={(e) => setF({ ...f, identifier: e.target.value })} /></div>
        <div><label htmlFor="password" className="label">{t('auth.password')}</label><input id="password" type="password" autoComplete="current-password" className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
        {error && <p className="rounded bg-white border border-danger p-3 text-sm text-danger" role="alert">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? t('auth.loggingIn') : t('auth.login')}</button>
      </form>
      {!admin && <p className="mt-6 text-sm text-muted">{t('auth.noAccount')} <Link to="/register" className="font-medium text-primary underline">{t('auth.register')}</Link></p>}
    </div>
  )
}

export function Register() {
  const { t } = useLanguage()
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const errText = useErrText()
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  usePageTitle(t('auth.register'))
  if (user) return <Navigate to="/account" replace />

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    const v = {}
    if (f.name.trim().length < 2) v.name = t('validation.required')
    if (!PHONE_RE.test(f.phone.replace(/[\s-]/g, ''))) v.phone = t('validation.phone')
    if (f.email && !EMAIL_RE.test(f.email)) v.email = t('validation.email')
    if (f.password.length < 8) v.password = t('validation.password')
    setErrors(v)
    if (Object.keys(v).length) return
    setBusy(true); setError('')
    try { await register({ ...f, phone: f.phone.replace(/[\s-]/g, '') }); navigate('/account', { replace: true }) }
    catch (err) { setError(errText(err)); setBusy(false) }
  }
  const field = (id, label, type = 'text', extra = {}) => (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} type={type} className="input" value={f[id]} onChange={(e) => setF({ ...f, [id]: e.target.value })} aria-invalid={!!errors[id]} {...extra} />
      {errors[id] && <p className="field-error" role="alert">{errors[id]}</p>}
    </div>
  )
  return (
    <div className="container-page max-w-md py-16">
      <h1 className="text-xl font-bold sm:text-2xl">{t('auth.register')}</h1>
      <form onSubmit={submit} noValidate className="mt-8 space-y-5">
        {field('name', t('auth.name'), 'text', { autoComplete: 'name' })}
        {field('phone', t('auth.phone'), 'tel', { autoComplete: 'tel', inputMode: 'tel', placeholder: '01XXXXXXXXX' })}
        {field('email', t('auth.email'), 'email', { autoComplete: 'email' })}
        {field('password', t('auth.password'), 'password', { autoComplete: 'new-password' })}
        <p className="-mt-3 text-xs text-muted">{t('auth.passwordHint')}</p>
        {error && <p className="rounded bg-white border border-danger p-3 text-sm text-danger" role="alert">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? t('auth.registering') : t('auth.register')}</button>
      </form>
      <p className="mt-6 text-sm text-muted">{t('auth.haveAccount')} <Link to="/login" className="font-medium text-primary underline">{t('auth.login')}</Link></p>
    </div>
  )
}
