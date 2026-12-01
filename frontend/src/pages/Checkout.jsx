import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useSettings } from '../context/SettingsContext.jsx'
import api, { errorCode } from '../services/api.js'
import { getPaymentConfig } from '../services/catalog.js'
import { DISTRICTS } from '../locales/districts.js'
import { EMAIL_RE, PHONE_RE, usePageTitle } from '../utils/helpers.js'

// Defined outside Checkout so inputs keep focus while typing
function Field({ id, label, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {error && <p id={`${id}-err`} className="field-error" role="alert">{error}</p>}
    </div>
  )
}

export default function Checkout() {
  const { t, tr, lang, money } = useLanguage()
  const { items, subtotal, clear } = useCart()
  const { user } = useAuth()
  const { settings } = useSettings()
  const navigate = useNavigate()
  usePageTitle(t('checkout.title'))

  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', district: '', notes: '' })
  const [method, setMethod] = useState('cod')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [onlineOk, setOnlineOk] = useState(false)
  const keyRef = useRef({ sig: '', key: '' })

  useEffect(() => { getPaymentConfig().then((c) => setOnlineOk(!!c.online)) }, [])
  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || user.name, phone: f.phone || user.phone, email: f.email || user.email || '' }))
  }, [user])

  // Delivery fee shown here is an estimate for display. The server calculates the real one.
  const isDhaka = form.district === 'Dhaka'
  const freeOver = Number(settings.free_delivery_over) || 0
  const fee = !form.district ? 0 : freeOver > 0 && subtotal >= freeOver ? 0 : Number((isDhaka ? settings.delivery_fee_dhaka : settings.delivery_fee_outside) || 0)
  const total = subtotal + fee

  if (items.length === 0) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-lg font-bold sm:text-xl">{t('cart.empty')}</h1>
        <Link to="/shop" className="btn-primary mt-6">{t('cart.continue')}</Link>
      </div>
    )
  }

  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value })

  const validate = () => {
    const e = {}
    if (form.name.trim().length < 2) e.name = t('validation.required')
    if (!PHONE_RE.test(form.phone.replace(/[\s-]/g, ''))) e.phone = t('validation.phone')
    if (form.email && !EMAIL_RE.test(form.email)) e.email = t('validation.email')
    if (form.address.trim().length < 5) e.address = t('validation.address')
    if (!form.district) e.district = t('validation.required')
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (submitting) return
    setFormError('')
    if (!validate()) return
    if (items.some((i) => typeof i.variantId !== 'number')) { setFormError(t('errors.ITEM_UNAVAILABLE')); return }

    // Same cart => same key, so a double click or retry cannot create two orders.
    const sig = items.map((i) => `${i.variantId}x${i.quantity}`).join(',') + method
    if (keyRef.current.sig !== sig) keyRef.current = { sig, key: crypto.randomUUID() }

    setSubmitting(true)
    try {
      const { data } = await api.post('/orders', {
        idempotencyKey: keyRef.current.key,
        paymentMethod: method,
        items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        customer: { ...form, phone: form.phone.replace(/[\s-]/g, '') },
      })
      clear()
      navigate('/order-success', { replace: true, state: { orderNumber: data.order.orderNumber, total: data.order.total } })
    } catch (err) {
      const code = errorCode(err)
      setFormError(t(`errors.${code}`) === `errors.${code}` ? t('errors.SERVER_ERROR') : t(`errors.${code}`))
      setSubmitting(false)
    }
  }

  return (
    <div className="container-page py-10">
      <h1 className="text-xl font-bold sm:text-2xl">{t('checkout.title')}</h1>
      <form onSubmit={submit} noValidate className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <h2 className="text-base font-bold">{t('checkout.details')}</h2>
          <Field id="name" label={t('checkout.name')} error={errors.name}><input id="name" autoComplete="name" className="input" value={form.name} onChange={set('name')} aria-invalid={!!errors.name} /></Field>
          <Field id="phone" label={t('checkout.phone')} error={errors.phone}><input id="phone" type="tel" inputMode="tel" autoComplete="tel" className="input" value={form.phone} onChange={set('phone')} placeholder="01XXXXXXXXX" aria-invalid={!!errors.phone} /></Field>
          <Field id="email" label={t('checkout.email')} error={errors.email}><input id="email" type="email" autoComplete="email" className="input" value={form.email} onChange={set('email')} aria-invalid={!!errors.email} /></Field>
          <Field id="district" label={t('checkout.district')} error={errors.district}>
            <select id="district" className="input" value={form.district} onChange={set('district')} aria-invalid={!!errors.district}>
              <option value="">{t('checkout.selectDistrict')}</option>
              {DISTRICTS.map(([en, bn]) => <option key={en} value={en}>{lang === 'bn' ? bn : en}</option>)}
            </select>
          </Field>
          <Field id="address" label={t('checkout.address')} error={errors.address}><textarea id="address" rows={3} autoComplete="street-address" className="input" value={form.address} onChange={set('address')} aria-invalid={!!errors.address} /></Field>
          <Field id="notes" label={t('checkout.notes')}><textarea id="notes" rows={2} maxLength={500} className="input" value={form.notes} onChange={set('notes')} /></Field>

          <fieldset>
            <legend className="mb-2 text-base font-bold">{t('checkout.payment')}</legend>
            <label className="flex cursor-pointer items-start gap-3 rounded-[2px] border border-line p-4 has-[:checked]:border-primary">
              <input type="radio" name="pay" value="cod" checked={method === 'cod'} onChange={() => setMethod('cod')} className="mt-1" />
              <span><span className="block font-medium">{t('checkout.cod')}</span><span className="text-sm text-muted">{t('checkout.codText')}</span></span>
            </label>
            <label className={`mt-3 flex items-start gap-3 rounded-[2px] border border-line p-4 ${onlineOk ? 'cursor-pointer has-[:checked]:border-primary' : 'opacity-60'}`}>
              <input type="radio" name="pay" value="online" disabled={!onlineOk} checked={method === 'online'} onChange={() => setMethod('online')} className="mt-1" />
              <span><span className="block font-medium">{t('checkout.online')}</span><span className="text-sm text-muted">{onlineOk ? '' : t('checkout.onlineSoon')}</span></span>
            </label>
          </fieldset>
        </div>

        <aside className="h-fit rounded-[2px] bg-white p-6">
          <h2 className="text-base font-bold">{t('checkout.summary')}</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {items.map((i) => (
              <li key={i.variantId} className="flex justify-between gap-3">
                <span>{tr(i, 'name')} <span className="text-muted">({i.size}, {t(`colors.${i.color}`)}) × {i.quantity}</span></span>
                <span className="shrink-0">{money(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between"><dt>{t('cart.subtotal')}</dt><dd>{money(subtotal)}</dd></div>
            <div className="flex justify-between"><dt>{t('cart.delivery')}</dt><dd>{form.district ? money(fee) : '—'}</dd></div>
            <div className="flex justify-between text-base font-bold"><dt>{t('cart.total')}</dt><dd>{money(total)}</dd></div>
          </dl>
          {formError && <p className="mt-4 rounded bg-white border border-danger p-3 text-sm text-danger" role="alert">{formError}</p>}
          <button type="submit" disabled={submitting} className="btn-primary mt-5 w-full">{submitting ? t('checkout.placing') : t('checkout.placeOrder')}</button>
        </aside>
      </form>
    </div>
  )
}
