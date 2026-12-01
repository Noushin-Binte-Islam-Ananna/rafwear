import { useEffect, useState } from 'react'
import api from '../services/api.js'
import { useSettings } from '../context/SettingsContext.jsx'
import { Card, Field, Notice, Title, apiMessage, uploadImage } from './ui.jsx'

// type: text | area | image | number
const GROUPS = [
  ['Announcement bar', [['announcement_bn', 'Text (বাংলা)'], ['announcement_en', 'Text (English)']]],
  ['Contact details (shown in the footer, contact page and floating buttons)', [['contact_phone', 'Phone (e.g. 01914-547637)'], ['contact_whatsapp', 'WhatsApp link (https://wa.me/8801XXXXXXXXX)'], ['contact_messenger', 'Messenger link (https://m.me/yourpage)'], ['social_facebook', 'Facebook page link'], ['contact_email', 'Email'], ['contact_address_bn', 'Address (বাংলা)', 'area'], ['contact_address_en', 'Address (English)', 'area']]],
  ['Delivery (৳)', [['delivery_fee_dhaka', 'Delivery charge, inside Dhaka', 'number'], ['delivery_fee_outside', 'Delivery charge, outside Dhaka', 'number'], ['free_delivery_over', 'Free delivery above (0 = never)', 'number']]],
  ['Banner & logo (images)', [['hero_image', 'Homepage banner', 'image'], ['logo_image', 'Logo (white on transparent)', 'image']]],
  ['Promotional section', [['promo_title_bn', 'Title (বাংলা)'], ['promo_title_en', 'Title (English)'], ['promo_text_bn', 'Text (বাংলা)', 'area'], ['promo_text_en', 'Text (English)', 'area'], ['promo_image', 'Background image', 'image'], ['promo_link', 'Button link (e.g. /shop?isNew=1)']]],
  ['More social links (full https:// URLs)', [['social_instagram', 'Instagram'], ['social_tiktok', 'TikTok'], ['social_youtube', 'YouTube']]],
  ['Homepage info boxes (leave empty to use defaults)', [['info_delivery_bn', 'Delivery (বাংলা)'], ['info_delivery_en', 'Delivery (English)'], ['info_return_bn', 'Returns (বাংলা)'], ['info_return_en', 'Returns (English)'], ['info_support_bn', 'Support (বাংলা)'], ['info_support_en', 'Support (English)'], ['info_payment_bn', 'Payment (বাংলা)'], ['info_payment_en', 'Payment (English)']]],
  ['About page', [['about_bn', 'Text (বাংলা)', 'area'], ['about_en', 'Text (English)', 'area']]],
  ['Policies (write your own real policies here)', [['policy_shipping_bn', 'Shipping (বাংলা)', 'area'], ['policy_shipping_en', 'Shipping (English)', 'area'], ['policy_return_bn', 'Return (বাংলা)', 'area'], ['policy_return_en', 'Return (English)', 'area'], ['policy_privacy_bn', 'Privacy (বাংলা)', 'area'], ['policy_privacy_en', 'Privacy (English)', 'area'], ['policy_terms_bn', 'Terms (বাংলা)', 'area'], ['policy_terms_en', 'Terms (English)', 'area']]],
]

function PaymentKeys() {
  const [f, setF] = useState({ storeId: '', storePassword: '' })
  const [passwordSet, setPasswordSet] = useState(false)
  const [msg, setMsg] = useState({ type: 'ok', text: '' })
  useEffect(() => { api.get('/admin/payment-settings').then((r) => { setF((x) => ({ ...x, storeId: r.data.storeId })); setPasswordSet(r.data.passwordSet) }).catch(() => {}) }, [])
  const save = async (e) => {
    e.preventDefault()
    try { await api.put('/admin/payment-settings', f); setPasswordSet(passwordSet || !!f.storePassword); setF({ ...f, storePassword: '' }); setMsg({ type: 'ok', text: 'Saved' }) } catch (x) { setMsg({ type: 'err', text: apiMessage(x) }) }
  }
  return (
    <Card className="mt-6">
      <h2 className="mb-1 text-sm">Online payment (SSLCommerz)</h2>
      <p className="mb-3 text-xs text-muted">Keys are stored encrypted on the server and are never sent back to the browser. Online payment is still switched off in this version: saving keys alone does not turn it on.</p>
      <Notice type={msg.type}>{msg.text}</Notice>
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <Field label="Store ID"><input className="input" autoComplete="off" value={f.storeId} onChange={(e) => setF({ ...f, storeId: e.target.value })} /></Field>
        <Field label={passwordSet ? 'Store password (saved, type to replace)' : 'Store password'}><input type="password" className="input" autoComplete="new-password" value={f.storePassword} onChange={(e) => setF({ ...f, storePassword: e.target.value })} placeholder={passwordSet ? '••••••••' : ''} /></Field>
        <div><button type="submit" className="btn-primary">Save keys</button></div>
      </form>
    </Card>
  )
}

function ChangePassword() {
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [msg, setMsg] = useState({ type: 'ok', text: '' })
  const save = async (e) => {
    e.preventDefault()
    if (f.newPassword !== f.confirm) { setMsg({ type: 'err', text: 'The new passwords do not match.' }); return }
    try { await api.post('/auth/change-password', { currentPassword: f.currentPassword, newPassword: f.newPassword }); setF({ currentPassword: '', newPassword: '', confirm: '' }); setMsg({ type: 'ok', text: 'Password changed.' }) }
    catch (x) { setMsg({ type: 'err', text: apiMessage(x) }) }
  }
  return (
    <Card className="mt-6">
      <h2 className="mb-3 text-sm">Change admin password</h2>
      <Notice type={msg.type}>{msg.text}</Notice>
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-3">
        <Field label="Current password"><input type="password" required autoComplete="current-password" className="input" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></Field>
        <Field label="New password (10+ characters)"><input type="password" required minLength={10} autoComplete="new-password" className="input" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} /></Field>
        <Field label="Repeat new password"><input type="password" required autoComplete="new-password" className="input" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></Field>
        <div><button type="submit" className="btn-primary">Change password</button></div>
      </form>
    </Card>
  )
}

export default function Settings() {
  const { settings, reload } = useSettings()
  const [v, setV] = useState({})
  const [msg, setMsg] = useState({ type: 'ok', text: '' })
  useEffect(() => { setV(settings) }, [settings])

  const up = async (key, file) => {
    try { const url = await uploadImage(file); setV((cur) => ({ ...cur, [key]: url })) } catch (e) { setMsg({ type: 'err', text: apiMessage(e) }) }
  }
  const save = async (e) => {
    e.preventDefault()
    const body = {}
    for (const [, fields] of GROUPS) for (const [k] of fields) body[k] = v[k] ?? ''
    try { await api.put('/admin/settings', body); await reload(); setMsg({ type: 'ok', text: 'Settings saved' }) } catch (x) { setMsg({ type: 'err', text: apiMessage(x) }) }
  }

  return (
    <>
      <Title>Website Settings</Title>
      <Notice type={msg.type}>{msg.text}</Notice>
      <form onSubmit={save} className="space-y-6">
        {GROUPS.map(([title, fields]) => (
          <Card key={title}>
            <h2 className="mb-3 font-bold">{title}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map(([k, label, type]) => (
                <Field key={k} label={label}>
                  {type === 'area' ? <textarea rows={3} className="input" value={v[k] || ''} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
                    : type === 'image' ? (
                      <div>
                        {v[k] && <img src={v[k]} alt="" className="mb-2 max-h-24 rounded" />}
                        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => e.target.files[0] && up(k, e.target.files[0])} />
                        {v[k] && <button type="button" className="ml-2 text-sm text-danger underline" onClick={() => setV({ ...v, [k]: '' })}>Use default</button>}
                      </div>
                    ) : <input type={type === 'number' ? 'number' : 'text'} min={type === 'number' ? 0 : undefined} className="input" value={v[k] || ''} onChange={(e) => setV({ ...v, [k]: e.target.value })} />}
                </Field>
              ))}
            </div>
          </Card>
        ))}
        <button type="submit" className="btn-primary">Save settings</button>
      </form>
      <PaymentKeys />
      <ChangePassword />
    </>
  )
}
