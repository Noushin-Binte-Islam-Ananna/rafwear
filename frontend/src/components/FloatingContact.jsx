import { MessageCircle, Send } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext.jsx'
import { useSettings } from '../context/SettingsContext.jsx'

// Black pills, bottom right, on every storefront page.
export default function FloatingContact() {
  const { t } = useLanguage()
  const { contact } = useSettings()
  const pill = 'inline-flex min-h-11 items-center gap-2 rounded-full border border-white/40 bg-primary px-4 text-sm font-bold text-white hover:bg-ink'
  return (
    <div className="no-print fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2">
      <a href={contact.whatsapp} target="_blank" rel="noopener noreferrer" className={pill} aria-label={t('store.whatsapp')}><MessageCircle size={18} /><span className="hidden sm:inline">{t('store.whatsapp')}</span></a>
      <a href={contact.messenger} target="_blank" rel="noopener noreferrer" className={pill} aria-label={t('store.messenger')}><Send size={18} /><span className="hidden sm:inline">{t('store.messenger')}</span></a>
    </div>
  )
}
