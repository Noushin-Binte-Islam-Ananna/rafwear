import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Minus, Plus } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext.jsx'
import { useSettings } from '../context/SettingsContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { getProduct, getProducts } from '../services/catalog.js'
import ProductImage from '../components/ProductImage.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { COLOR_HEX, effectivePrice, isOnSale, productImage, usePageTitle } from '../utils/helpers.js'

export default function ProductDetail() {
  const { slug } = useParams()
  const { t, tr, money } = useLanguage()
  const { st } = useSettings()
  const { add, MAX_QTY, openDrawer } = useCart()
  const navigate = useNavigate()
  const [state, setState] = useState({ loading: true, product: null, error: false })
  const [related, setRelated] = useState([])
  const [size, setSize] = useState('')
  const [color, setColor] = useState('')
  const [qty, setQty] = useState(1)
  const [active, setActive] = useState(0)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    let live = true
    setState({ loading: true, product: null, error: false })
    setSize(''); setColor(''); setQty(1); setActive(0); setAdded(false)
    getProduct(slug)
      .then((r) => {
        if (!live) return
        setState({ loading: false, product: r.product, error: false })
        if (r.product) {
          getProducts({ category: r.product.categorySlug, limit: 5 }).then((x) => live && setRelated(x.products.filter((p) => p.id !== r.product.id).slice(0, 4))).catch(() => {})
        }
      })
      .catch(() => live && setState({ loading: false, product: null, error: true }))
    return () => { live = false }
  }, [slug])

  const product = state.product
  const name = tr(product, 'name')
  usePageTitle(name)

  const sizes = useMemo(() => [...new Set((product?.variants || []).map((v) => v.size))], [product])
  const colors = useMemo(() => [...new Set((product?.variants || []).map((v) => v.color))], [product])

  // Auto-select when there is only one choice
  useEffect(() => {
    if (sizes.length === 1) setSize(sizes[0])
    if (colors.length === 1) setColor(colors[0])
  }, [sizes, colors])

  if (state.loading) return <p className="container-page py-20 text-muted">{t('common.loading')}</p>
  if (state.error) return <p className="container-page py-20 text-center">{t('common.error')}</p>
  if (!product) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-lg font-bold sm:text-xl">{t('product.notFound')}</h1>
        <Link to="/shop" className="btn-primary mt-6">{t('nav.shop')}</Link>
      </div>
    )
  }

  const variants = product.variants
  const variant = variants.find((v) => v.size === size && v.color === color)
  const optionAvailable = (kind, value) =>
    variants.some((v) => v[kind] === value && v.stock > 0 && (kind === 'size' ? !color || v.color === color : !size || v.size === size))
  const maxQty = variant ? Math.min(MAX_QTY, variant.stock) : 1
  const images = product.images.length ? product.images : [productImage(product)]
  const soldOut = variants.length === 0 || !variants.some((v) => v.stock > 0)
  const canBuy = variant && variant.stock > 0

  const doAdd = () => { if (!canBuy) return; add(product, variant, qty); setAdded(true); setTimeout(() => setAdded(false), 2000); openDrawer() }
  const buyNow = () => { if (!canBuy) return; add(product, variant, qty); navigate('/checkout') }
  const chip = (active, disabled) => `min-h-11 min-w-11 rounded-full border px-4 text-sm transition-colors ${disabled ? 'cursor-not-allowed border-line text-muted line-through' : active ? 'border-primary bg-primary text-white' : 'border-line hover:border-primary'}`

  return (
    <div className="container-page py-10">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
        <Link to="/shop" className="hover:text-primary">{t('nav.shop')}</Link> / <Link to={`/shop/${product.categorySlug}`} className="hover:text-primary">{t(`categories.${product.categorySlug}`)}</Link>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <div className="overflow-hidden rounded-[2px] bg-white">
            <ProductImage src={images[active]} alt={name} width="600" height="800" loading="eager" className="aspect-[3/4] w-full object-cover" />
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {images.map((src, i) => (
                <button key={src + i} type="button" onClick={() => setActive(i)} aria-label={`${name} ${i + 1}`} aria-current={i === active}
                  className={`h-20 w-16 shrink-0 overflow-hidden rounded border-2 ${i === active ? 'border-primary' : 'border-transparent'}`}>
                  <ProductImage src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap gap-2">
            {product.isNew && <span className="badge border border-line bg-white">{t('product.new')}</span>}
            {isOnSale(product) && <span className="badge bg-primary text-white">-{Math.round((1 - product.salePrice / product.price) * 100)}%</span>}
            {product.isDemo && <span className="badge border border-line bg-white text-muted">{t('product.demo')}</span>}
          </div>
          <h1 className="mt-2 text-xl font-bold sm:text-2xl">{name}</h1>
          <p className="mt-3 text-2xl">
            <span className="font-bold">{money(effectivePrice(product))}</span>
            {isOnSale(product) && <span className="ml-3 text-lg text-muted line-through">{money(product.price)}</span>}
          </p>
          <p className="mt-4 whitespace-pre-line text-ink">{tr(product, 'description')}</p>

          {soldOut ? (
            <p className="mt-6 font-bold text-danger">{t('product.outOfStock')}</p>
          ) : (
            <>
              <fieldset className="mt-6">
                <legend className="mb-2 text-sm font-medium">{t('product.selectSize')}</legend>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((s) => { const ok = optionAvailable('size', s); return (
                    <button key={s} type="button" disabled={!ok} aria-pressed={size === s} onClick={() => { setSize(s); setQty(1) }} className={chip(size === s, !ok)}>{s}</button>
                  ) })}
                </div>
              </fieldset>
              <fieldset className="mt-5">
                <legend className="mb-2 text-sm font-medium">{t('product.selectColor')}</legend>
                <div className="flex flex-wrap gap-2">
                  {colors.map((c) => { const ok = optionAvailable('color', c); return (
                    <button key={c} type="button" disabled={!ok} aria-pressed={color === c} onClick={() => { setColor(c); setQty(1) }} className={`${chip(color === c, !ok)} inline-flex items-center gap-2`}>
                      <span className="h-4 w-4 rounded-full border border-black/30" style={{ background: COLOR_HEX[c] || '#999' }} />{t(`colors.${c}`)}
                    </button>
                  ) })}
                </div>
              </fieldset>

              <div className="mt-5">
                <p className="mb-2 text-sm font-medium">{t('product.quantity')}</p>
                <div className="inline-flex items-center rounded-[2px] border border-line">
                  <button type="button" className="inline-flex h-11 w-11 items-center justify-center" aria-label={t('cart.decrease')} disabled={qty <= 1} onClick={() => setQty(qty - 1)}><Minus size={16} /></button>
                  <span className="w-10 text-center" aria-live="polite">{qty}</span>
                  <button type="button" className="inline-flex h-11 w-11 items-center justify-center" aria-label={t('cart.increase')} disabled={!variant || qty >= maxQty} onClick={() => setQty(qty + 1)}><Plus size={16} /></button>
                </div>
              </div>

              <p className="mt-4 text-sm" aria-live="polite">
                {!variant ? <span className="text-muted">{t('product.chooseOptions')}</span>
                  : variant.stock <= 0 ? <span className="text-danger">{t('product.outOfStock')}</span>
                  : variant.stock <= 5 ? <span className="text-ink">{t('product.onlyLeft', { n: variant.stock })}</span>
                  : <span className="text-success">{t('product.inStock')}</span>}
              </p>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <button type="button" onClick={doAdd} disabled={!canBuy} className="btn-primary flex-1">{added ? t('product.added') : t('product.addToCart')}</button>
                <button type="button" onClick={buyNow} disabled={!canBuy} className="btn-accent flex-1">{t('product.buyNow')}</button>
              </div>
            </>
          )}

          <div className="mt-8 divide-y divide-line border-y border-line">
            <details className="py-3"><summary className="cursor-pointer font-medium">{t('product.sizeGuide')}</summary><p className="mt-2 text-sm text-ink">{t('product.sizeGuideText')}</p></details>
            <details className="py-3"><summary className="cursor-pointer font-medium">{t('product.deliveryInfo')}</summary><p className="mt-2 text-sm text-ink">{st('info_delivery') || t('home.infoDeliveryText')} <Link to="/shipping-policy" className="underline">{t('product.viewPolicy')}</Link></p></details>
            <details className="py-3"><summary className="cursor-pointer font-medium">{t('product.returnPolicy')}</summary><p className="mt-2 text-sm text-ink">{st('info_return') || t('home.infoReturnText')} <Link to="/return-policy" className="underline">{t('product.viewPolicy')}</Link></p></details>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16" aria-labelledby="rel">
          <h2 id="rel" className="text-lg font-bold sm:text-xl">{t('product.related')}</h2>
          <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}
    </div>
  )
}
