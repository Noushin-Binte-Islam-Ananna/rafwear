import { useLanguage } from '../context/LanguageContext.jsx'

export default function BrandIntro() {
  const { t } = useLanguage()
  return (
    <section className="container-page pb-14">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-lg font-bold sm:text-xl">{t('home.brandTitle')}</h2>
        <p className="mt-4 text-ink">{t('home.brandText')}</p>
        <p className="mt-4 text-xs font-medium tracking-[0.3em] text-muted">{t('brand.tagline')}</p>
      </div>
    </section>
  )
}
