import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import bn from '../locales/bn.js'
import en from '../locales/en.js'

const dictionaries = { bn, en }
const STORAGE_KEY = 'rafwear_lang'
const LanguageContext = createContext(null)

function getInitialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'bn' || saved === 'en') return saved
  } catch { /* storage blocked: use default */ }
  return 'bn'
}

const lookup = (dict, key) => key.split('.').reduce((o, p) => (o ? o[p] : undefined), dict)

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(getInitialLang)

  useEffect(() => {
    document.documentElement.lang = lang
    try { localStorage.setItem(STORAGE_KEY, lang) } catch { /* ignore */ }
  }, [lang])

  const setLang = useCallback((next) => { if (next === 'bn' || next === 'en') setLangState(next) }, [])

  // t('shop.results', { n: 5 }) -> text in current language, falls back to English, then to the key
  const t = useCallback((key, vars) => {
    let text = lookup(dictionaries[lang], key) ?? lookup(dictionaries.en, key) ?? key
    if (vars && typeof text === 'string') for (const [k, v] of Object.entries(vars)) text = text.replace(`{${k}}`, v)
    return text
  }, [lang])

  // tr(product, 'name') -> product.name_bn or product.name_en, falling back to whichever exists
  const tr = useCallback((obj, field) => {
    if (!obj) return ''
    const other = lang === 'bn' ? 'en' : 'bn'
    return obj[`${field}_${lang}`] || obj[`${field}_${other}`] || ''
  }, [lang])

  const money = useCallback((n) => `৳${new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-US').format(Number(n) || 0)}`, [lang])
  const num = useCallback((n) => new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-US').format(Number(n) || 0), [lang])
  const date = useCallback((d) => new Date(d).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), [lang])

  const value = useMemo(() => ({ lang, setLang, t, tr, money, num, date }), [lang, setLang, t, tr, money, num, date])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used inside <LanguageProvider>')
  return ctx
}
