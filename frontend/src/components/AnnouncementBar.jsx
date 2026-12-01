import { useLanguage } from '../context/LanguageContext.jsx'
import { useSettings } from '../context/SettingsContext.jsx'

export default function AnnouncementBar() {
  const { t } = useLanguage()
  const { st } = useSettings()
  return <div className="bg-primary px-4 py-2 text-center text-xs text-clay">{st('announcement') || t('announcement')}</div>
}
