import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext.jsx'
import { getProducts } from '../services/catalog.js'
import ProductCard from './ProductCard.jsx'

export default function FeaturedProducts() {
  const { t } = useLanguage()
  const [state, setState] = useState({ loading: true, products: [], demo: false, error: false })

  useEffect(() => {
    let live = true
    getProducts({ featured: '1', limit: 8 })
      .then((r) => live && setState({ loading: false, products: r.products, demo: r.demo, error: false }))
      .catch(() => live && setState({ loading: false, products: [], demo: false, error: true }))
    return () => { live = false }
  }, [])

  return (
    <section className="py-14" aria-labelledby="feat-heading">
      <div className="container-page">
        <div className="flex items-end justify-between gap-4">
          <h2 id="feat-heading" className="text-lg font-bold sm:text-xl">{t('home.featured')}</h2>
          <Link to="/shop" className="text-sm font-medium underline decoration-primary decoration-2 underline-offset-4">{t('home.viewAll')}</Link>
        </div>
        {state.demo && <p className="mt-3 text-sm text-muted">{t('shop.demoNotice')}</p>}
        {state.loading && <p className="mt-8 text-muted">{t('common.loading')}</p>}
        {state.error && <p className="mt-8 text-muted">{t('common.error')}</p>}
        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
          {state.products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </div>
    </section>
  )
}
