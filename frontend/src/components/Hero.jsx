import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { ASSETS } from '../config/assets.js'
import { useLanguage } from '../context/LanguageContext.jsx'
import { useSettings } from '../context/SettingsContext.jsx'

// Banner image is shown whole. A black-to-transparent overlay fades its bottom edge.
// On desktop the text sits over that fade; on phones it sits below the image.
export default function Hero() {
  const { t } = useLanguage()
  const { settings } = useSettings()
  const img = settings.hero_image ? { src: settings.hero_image } : ASSETS.hero

  return (
    <section className="relative bg-primary text-white">
      <div className="relative">
        <img src={img.src} width={img.width} height={img.height} alt={t('hero.imageAlt')} fetchPriority="high" className="block h-auto w-full" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black to-transparent md:h-3/5" />
      </div>
      <div className="container-page py-8 md:absolute md:inset-x-0 md:bottom-0 md:mx-auto md:pb-10 md:pt-0">
        <h1 className="text-2xl font-bold sm:text-3xl md:text-4xl">{t('hero.heading')}</h1>
        <p className="mt-2 text-sm text-white/80 sm:text-base">{t('hero.text')}</p>
        <Link to="/shop" className="btn-accent mt-5 min-h-12 px-8">{t('hero.cta')} <ArrowRight size={18} /></Link>
      </div>
    </section>
  )
}
