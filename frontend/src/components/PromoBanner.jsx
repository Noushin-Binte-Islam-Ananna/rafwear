import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext.jsx'
import { useSettings } from '../context/SettingsContext.jsx'

export default function PromoBanner() {
  const { t } = useLanguage()
  const { settings, st } = useSettings()
  return (
    <section className="container-page py-14">
      <div className="relative overflow-hidden rounded-[2px] bg-ink text-white">
        {settings.promo_image && <img src={settings.promo_image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-40" />}
        <div className="relative flex flex-col items-start gap-5 p-8 sm:p-12 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-bold sm:text-xl sm:text-3xl">{st('promo_title') || t('home.promoTitle')}</h2>
            <p className="mt-2 max-w-lg text-white/75">{st('promo_text') || t('home.promoText')}</p>
          </div>
          <Link to={settings.promo_link || '/shop?isNew=1'} className="btn-accent shrink-0">{t('home.promoCta')}</Link>
        </div>
      </div>
    </section>
  )
}
