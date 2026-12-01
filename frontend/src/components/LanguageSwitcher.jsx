import { useLanguage } from '../context/LanguageContext.jsx'

// Sits on the black header
export default function LanguageSwitcher() {
  const { lang, setLang, t } = useLanguage()
  const base = 'min-h-9 px-3 text-sm font-medium transition-colors'
  const on = 'bg-clay text-primary'
  const off = 'bg-transparent text-white hover:bg-white/10'
  return (
    <div role="group" aria-label={t('nav.language')} className="inline-flex overflow-hidden rounded-[2px] border border-white/40">
      <button type="button" onClick={() => setLang('bn')} aria-pressed={lang === 'bn'} className={`${base} ${lang === 'bn' ? on : off}`}>বাংলা</button>
      <button type="button" onClick={() => setLang('en')} aria-pressed={lang === 'en'} className={`${base} ${lang === 'en' ? on : off}`}>English</button>
    </div>
  )
}
