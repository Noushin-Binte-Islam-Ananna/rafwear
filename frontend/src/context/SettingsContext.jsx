import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import api from '../services/api.js'
import { useLanguage } from './LanguageContext.jsx'
import { CONTACT_DEFAULTS, telHref } from '../config/contact.js'

const SettingsContext = createContext({ settings: {}, st: () => '', contact: CONTACT_DEFAULTS })

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState({})
  const { lang } = useLanguage()

  const load = () => api.get('/settings').then((r) => setSettings(r.data.settings || {})).catch(() => setSettings({}))
  useEffect(() => { load() }, [])

  // st('announcement') -> setting for the current language (announcement_bn / _en), with fallback
  const st = useMemo(() => (base) => {
    const other = lang === 'bn' ? 'en' : 'bn'
    return settings[`${base}_${lang}`] || settings[`${base}_${other}`] || ''
  }, [settings, lang])

  // Contact details: admin Settings win, config/contact.js is the fallback
  const contact = useMemo(() => {
    const phone = settings.contact_phone || CONTACT_DEFAULTS.phone
    return {
      phone, tel: telHref(phone),
      whatsapp: settings.contact_whatsapp || CONTACT_DEFAULTS.whatsapp,
      email: settings.contact_email || CONTACT_DEFAULTS.email,
      facebook: settings.social_facebook || CONTACT_DEFAULTS.facebook,
      messenger: settings.contact_messenger || CONTACT_DEFAULTS.messenger,
    }
  }, [settings])

  const value = useMemo(() => ({ settings, st, contact, reload: load }), [settings, st, contact])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export const useSettings = () => useContext(SettingsContext)
