import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext.jsx'
import ProductImage from './ProductImage.jsx'
import { effectivePrice, isOnSale, productImage } from '../utils/helpers.js'

export default function ProductCard({ product }) {
  const { t, tr, money } = useLanguage()
  const soldOut = product.variants.length > 0 && !product.variants.some((v) => v.stock > 0)
  const name = tr(product, 'name')
  const category = tr(product, 'category_name') || t(`categories.${product.categorySlug}`)
  const off = isOnSale(product) ? Math.round((1 - product.salePrice / product.price) * 100) : 0

  return (
    <article className="group">
      <Link to={`/product/${product.slug}`} className="block">
        <div className="relative overflow-hidden rounded-[2px] border border-line bg-white">
          <ProductImage src={productImage(product)} alt={name} width="600" height="800" className="aspect-[3/4] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
          <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
            {off > 0 && <span className="badge bg-primary text-white">-{off}%</span>}
            {product.isNew && <span className="badge border border-line bg-white text-primary">{t('product.new')}</span>}
            {product.isDemo && <span className="badge border border-line bg-white text-muted">{t('product.demo')}</span>}
          </div>
          {soldOut && <span className="badge absolute right-2 top-2 border border-primary bg-white text-primary">{t('store.soldOut')}</span>}
        </div>
        <p className="mt-3 text-xs text-muted">{category}</p>
        <h3 className="font-sans text-sm font-bold normal-case tracking-normal sm:text-base">{name}</h3>
      </Link>
      <p className="mt-1 text-sm">
        <span className="font-bold">{money(effectivePrice(product))}</span>
        {off > 0 && <span className="ml-2 text-muted line-through">{money(product.price)}</span>}
      </p>
    </article>
  )
}
