import { useLanguage } from '../context/LanguageContext.jsx'
import { useSettings } from '../context/SettingsContext.jsx'

export default function InfoSection() {
  const { t } = useLanguage()
  const { st } = useSettings()
  const items = [
    ['infoDelivery', 'info_delivery'], ['infoReturn', 'info_return'], ['infoSupport', 'info_support'], ['infoPayment', 'info_payment'],
  ]
  return (
    <section className="border-t border-line" aria-label={t('home.infoTitle')}>
      <div className="container-page grid gap-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(([k, setting]) => (
          <div key={k}>
            <h3 className="font-bold">{t(`home.${k}`)}</h3>
            <p className="mt-1 text-sm text-muted">{st(setting) || t(`home.${k}Text`)}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
