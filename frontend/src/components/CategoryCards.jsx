import { Link } from 'react-router-dom'
import { ASSETS, CATEGORY_SLUGS } from '../config/assets.js'
import { useLanguage } from '../context/LanguageContext.jsx'

export default function CategoryCards() {
  const { t } = useLanguage()
  return (
    <section className="container-page py-14" aria-labelledby="cat-heading">
      <h2 id="cat-heading" className="text-lg font-bold sm:text-xl">{t('home.categories')}</h2>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {CATEGORY_SLUGS.map((slug) => (
          <Link key={slug} to={`/shop/${slug}`} className="group block overflow-hidden rounded-[2px] border border-line bg-white">
            <img src={ASSETS.categoryImage(slug)} alt="" loading="lazy" width="800" height="1000" className="aspect-[3/4] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            <div className="flex items-center justify-between bg-primary px-4 py-3 text-white">
              <span className="font-bold">{t(`categories.${slug}`)}</span>
              <span className="text-sm text-clay">{t('home.browse')}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
