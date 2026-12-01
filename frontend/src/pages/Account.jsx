import { useEffect, useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useParams } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import api from '../services/api.js'
import { usePageTitle } from '../utils/helpers.js'

export function RequireAuth() {
  const { user, loading } = useAuth()
  const { t } = useLanguage()
  const loc = useLocation()
  if (loading) return <p className="container-page py-20 text-muted">{t('common.loading')}</p>
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  return <Outlet />
}

export function Account() {
  const { t } = useLanguage()
  const { user, setUser, logout } = useAuth()
  const [f, setF] = useState({ name: user.name, email: user.email || '' })
  const [msg, setMsg] = useState('')
  usePageTitle(t('account.title'))
  const save = async (e) => {
    e.preventDefault(); setMsg('')
    try { const { data } = await api.put('/auth/me', f); setUser(data.user); setMsg(t('account.saved')) } catch { setMsg(t('errors.SERVER_ERROR')) }
  }
  return (
    <div className="container-page max-w-xl py-12">
      <h1 className="text-xl font-bold sm:text-2xl">{t('account.title')}</h1>
      <form onSubmit={save} className="mt-8 space-y-5">
        <h2 className="text-base font-bold">{t('account.profile')}</h2>
        <div><label htmlFor="n" className="label">{t('auth.name')}</label><input id="n" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label htmlFor="p" className="label">{t('auth.phone')}</label><input id="p" className="input bg-white" value={user.phone} readOnly /></div>
        <div><label htmlFor="e" className="label">{t('auth.email')}</label><input id="e" type="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        {msg && <p role="status" className="text-sm text-ink">{msg}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn-primary">{t('account.save')}</button>
          <Link to="/account/orders" className="btn-outline">{t('account.orders')}</Link>
          <button type="button" onClick={logout} className="btn-outline">{t('auth.logout')}</button>
        </div>
      </form>
    </div>
  )
}

export function Orders() {
  const { t, money, date } = useLanguage()
  const [state, setState] = useState({ loading: true, orders: [], error: false })
  usePageTitle(t('account.orders'))
  useEffect(() => {
    api.get('/orders').then((r) => setState({ loading: false, orders: r.data.orders, error: false })).catch(() => setState({ loading: false, orders: [], error: true }))
  }, [])
  return (
    <div className="container-page max-w-3xl py-12">
      <h1 className="text-xl font-bold sm:text-2xl">{t('account.orders')}</h1>
      {state.loading && <p className="mt-6 text-muted">{t('common.loading')}</p>}
      {state.error && <p className="mt-6">{t('common.error')}</p>}
      {!state.loading && !state.error && state.orders.length === 0 && <p className="mt-6 text-muted">{t('account.noOrders')}</p>}
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {state.orders.map((o) => (
          <li key={o.order_number}>
            <Link to={`/account/orders/${o.order_number}`} className="flex flex-wrap items-center justify-between gap-2 py-4 hover:bg-clay">
              <span><span className="block font-bold">{o.order_number}</span><span className="text-sm text-muted">{date(o.created_at)}</span></span>
              <span className="text-sm">{t(`status.${o.order_status}`)} · {t(`status.${o.payment_status}`)}</span>
              <span className="font-bold">{money(o.total)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function OrderDetail() {
  const { orderNumber } = useParams()
  const { t, tr, money, date } = useLanguage()
  const [state, setState] = useState({ loading: true, order: null })
  usePageTitle(orderNumber)
  useEffect(() => {
    api.get(`/orders/${encodeURIComponent(orderNumber)}`).then((r) => setState({ loading: false, order: r.data.order })).catch(() => setState({ loading: false, order: null }))
  }, [orderNumber])
  const o = state.order
  return (
    <div className="container-page max-w-3xl py-12">
      <Link to="/account/orders" className="text-sm underline underline-offset-4">{t('account.back')}</Link>
      {state.loading && <p className="mt-6 text-muted">{t('common.loading')}</p>}
      {!state.loading && !o && <p className="mt-6">{t('errors.ORDER_NOT_FOUND')}</p>}
      {o && (
        <>
          <h1 className="mt-4 text-xl font-bold sm:text-2xl">{o.order_number}</h1>
          <p className="text-sm text-muted">{date(o.created_at)}</p>
          <div className="mt-6 grid gap-4 rounded-[2px] bg-white p-5 text-sm sm:grid-cols-2">
            <p><span className="text-muted">{t('account.status')}: </span><strong>{t(`status.${o.order_status}`)}</strong></p>
            <p><span className="text-muted">{t('account.paymentStatus')}: </span><strong>{t(`status.${o.payment_method}`)} · {t(`status.${o.payment_status}`)}</strong></p>
            {o.courier_name && <p><span className="text-muted">{t('account.courier')}: </span>{o.courier_name}</p>}
            {o.tracking_code && <p><span className="text-muted">{t('account.trackingCode')}: </span>{o.tracking_code}</p>}
          </div>
          <h2 className="mt-8 text-base font-bold">{t('account.items')}</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
            {o.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3 py-3">
                <span>{tr(i, 'product_name')} <span className="text-muted">({i.size}, {t(`colors.${i.color}`)}) × {i.quantity}</span></span>
                <span>{money(i.line_total)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1 text-sm">
            <div className="flex justify-between"><dt>{t('cart.subtotal')}</dt><dd>{money(o.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>{t('cart.delivery')}</dt><dd>{money(o.delivery_fee)}</dd></div>
            <div className="flex justify-between text-base font-bold"><dt>{t('cart.total')}</dt><dd>{money(o.total)}</dd></div>
          </dl>
          <h2 className="mt-8 text-base font-bold">{t('account.deliveryTo')}</h2>
          <p className="mt-2 text-sm text-ink">{o.customer_name}, {o.phone}<br />{o.address}, {o.district}</p>
        </>
      )}
    </div>
  )
}
