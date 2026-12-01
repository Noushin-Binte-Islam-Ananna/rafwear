import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext.jsx'
import { useSettings } from '../context/SettingsContext.jsx'
import api from '../services/api.js'
import Logo from './Logo.jsx'
import { CATEGORY_SLUGS } from '../config/assets.js'

function TrackOrder() {
  const { t } = useLanguage()
  const [n, setN] = useState('')
  const [res, setRes] = useState(null) // { status } | { error }
  const [busy, setBusy] = useState(false)
  const go = async (e) => {
    e.preventDefault()
    if (!n.trim() || busy) return
    setBusy(true); setRes(null)
    try {
      const { data } = await api.get(`/orders/track/${encodeURIComponent(n.trim())}`)
      setRes({ status: data.orderStatus })
    } catch { setRes({ error: true }) }
    setBusy(false)
  }
  return (
    <form onSubmit={go}>
      <label htmlFor="track" className="font-bold">{t('store.track')}</label>
      <div className="mt-3 flex gap-2">
        <input id="track" value={n} onChange={(e) => setN(e.target.value)} placeholder={t('store.trackHint')} className="input !min-h-10 text-ink" autoComplete="off" />
        <button type="submit" disabled={busy} className="btn-accent !min-h-10 shrink-0">{t('store.trackBtn')}</button>
      </div>
      <p className="mt-2 min-h-5 text-sm" role="status">
        {res?.status && <>{t('store.trackStatus')}: <strong>{t(`status.${res.status}`)}</strong></>}
        {res?.error && <span className="text-white/80">{t('store.trackNotFound')}</span>}
      </p>
    </form>
  )
}

export default function Footer() {
  const { t } = useLanguage()
  const { settings, st, contact } = useSettings()
  const extra = [['social_instagram', 'Instagram'], ['social_tiktok', 'TikTok'], ['social_youtube', 'YouTube']].filter(([k]) => settings[k])
  const link = 'text-sm text-white/70 hover:text-white'
  const ext = { target: '_blank', rel: 'noopener noreferrer', className: link }
  return (
    <footer className="bg-primary text-white">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo variant="full" />
          <p className="mt-2 text-sm text-white/70">{t('store.secondary')}</p>
        </div>
        <div>
          <h3 className="text-sm">{t('footer.service')}</h3>
          <ul className="mt-3 space-y-2">
            {CATEGORY_SLUGS.map((s) => <li key={s}><Link to={`/shop/${s}`} className={link}>{t(`categories.${s}`)}</Link></li>)}
            <li><Link to="/about" className={link}>{t('footer.about')}</Link></li>
            <li><Link to="/shipping-policy" className={link}>{t('footer.shipping')}</Link></li>
            <li><Link to="/return-policy" className={link}>{t('footer.returns')}</Link></li>
            <li><Link to="/privacy-policy" className={link}>{t('footer.privacy')}</Link></li>
            <li><Link to="/terms" className={link}>{t('footer.terms')}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm">{t('footer.contact')}</h3>
          <ul className="mt-3 space-y-2">
            <li><a href={contact.tel} className={link}>{t('store.phone')}: {contact.phone}</a></li>
            <li><a href={contact.whatsapp} {...ext}>{t('store.whatsapp')}</a></li>
            <li><a href={contact.messenger} {...ext}>{t('store.messenger')}</a></li>
            <li><a href={contact.facebook} {...ext}>{t('store.facebook')}</a></li>
            <li><a href={`mailto:${contact.email}`} className={link}>{contact.email}</a></li>
            {extra.map(([k, label]) => <li key={k}><a href={settings[k]} {...ext}>{label}</a></li>)}
            {st('contact_address') && <li className="text-sm text-white/70">{st('contact_address')}</li>}
          </ul>
        </div>
        <TrackOrder />
      </div>
      <div className="border-t border-white/15 py-5 text-center text-xs text-white/60">© {new Date().getFullYear()} RAFWEAR. {t('footer.rights')}</div>
    </footer>
  )
}
