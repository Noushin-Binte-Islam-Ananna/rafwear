import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext.jsx'
import { getCategories, getProducts } from '../services/catalog.js'
import ProductCard from '../components/ProductCard.jsx'
import { COLOR_HEX, usePageTitle } from '../utils/helpers.js'

const SIZES = ['M', 'L', 'XL', 'XXL']
const COLORS = ['Black', 'White', 'Beige', 'Grey', 'Navy', 'Olive']
const PER_PAGE = 12
const PRICE_MAX = 10000 // slider top = "any price"

export default function Shop() {
  const { t, tr, money } = useLanguage()
  const { category } = useParams()
  const [sp, setSp] = useSearchParams()
  const [cats, setCats] = useState([])
  const [maxPrice, setMaxPrice] = useState(Number(sp.get('maxPrice')) || PRICE_MAX)
  const [data, setData] = useState({ products: [], total: 0, loading: true, error: false, demo: false })
  const [pageState, setPageState] = useState({ key: '', page: 1 })
  const [retry, setRetry] = useState(0)
  const spRef = useRef(sp)
  spRef.current = sp

  const q = sp.get('q') || ''
  const filters = { category, q, sort: sp.get('sort') || 'newest', maxPrice: sp.get('maxPrice') || '', size: sp.get('size') || '', color: sp.get('color') || '', isNew: sp.get('isNew') || '' }
  const key = `${category || ''}|${sp.toString()}`
  const page = pageState.key === key ? pageState.page : 1
  const currentCat = cats.find((c) => c.slug === category)
  const title = category ? (currentCat ? tr(currentCat, 'name') : t(`categories.${category}`)) : q ? t('shop.searchResults', { q }) : t('shop.title')
  usePageTitle(title)

  useEffect(() => { getCategories().then(setCats).catch(() => {}) }, [])

  useEffect(() => {
    let live = true
    setData((d) => ({ ...d, loading: true, error: false }))
    getProducts({ ...filters, page, limit: PER_PAGE })
      .then((r) => live && setData((d) => ({ products: page === 1 ? r.products : [...d.products, ...r.products], total: r.total, loading: false, error: false, demo: r.demo })))
      .catch(() => live && setData((d) => ({ ...d, loading: false, error: true })))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, page, retry])

  const setParam = (name, value) => {
    const next = new URLSearchParams(spRef.current)
    if (value) next.set(name, value); else next.delete(name)
    setSp(next, { replace: true })
  }

  // Slider: wait 300 ms after the last move before changing the URL
  useEffect(() => {
    const id = setTimeout(() => {
      const want = maxPrice >= PRICE_MAX ? '' : String(maxPrice)
      if ((spRef.current.get('maxPrice') || '') !== want) setParam('maxPrice', want)
    }, 300)
    return () => clearTimeout(id)
  }, [maxPrice])

  const hasFilters = filters.maxPrice || filters.size || filters.color || filters.isNew
  const reset = () => { setMaxPrice(PRICE_MAX); setSp(q ? { q } : {}, { replace: true }) }
  const search = q ? `?q=${encodeURIComponent(q)}` : ''

  return (
    <div className="container-page py-10">
      <h1 className="text-xl font-bold sm:text-2xl">{title}</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
        {/* Sidebar (stacks on top on phones) */}
        <aside aria-label={t('shop.filters')} className="space-y-6 border border-line bg-white p-4 lg:self-start">
          <div>
            <h2 className="mb-2 text-xs">{t('store.category')}</h2>
            <div className="flex flex-wrap gap-2">
              <Link to={`/shop${search}`} className="chip" aria-current={!category ? 'true' : undefined}>{t('shop.all')}</Link>
              {cats.map((c) => <Link key={c.slug} to={`/shop/${c.slug}${search}`} className="chip" aria-current={category === c.slug ? 'true' : undefined}>{tr(c, 'name')}</Link>)}
            </div>
          </div>
          <div>
            <h2 className="mb-2 text-xs">{t('shop.size')}</h2>
            <div className="flex flex-wrap gap-2">
              {SIZES.map((s) => <button key={s} type="button" className="chip" aria-pressed={filters.size === s} onClick={() => setParam('size', filters.size === s ? '' : s)}>{s}</button>)}
            </div>
          </div>
          <div>
            <h2 className="mb-2 text-xs">{t('shop.color')}</h2>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button key={c} type="button" className="chip" aria-pressed={filters.color === c} onClick={() => setParam('color', filters.color === c ? '' : c)}>
                  <span className="h-3.5 w-3.5 rounded-full border border-muted/40" style={{ background: COLOR_HEX[c] }} />{t(`colors.${c}`)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="max-price" className="mb-2 block font-display text-xs font-bold uppercase tracking-[.04em]">{t('store.maxPrice')}: <span className="font-sans">{maxPrice >= PRICE_MAX ? t('store.anyPrice') : money(maxPrice)}</span></label>
            <input id="max-price" type="range" min="500" max={PRICE_MAX} step="100" value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="w-full accent-black" />
          </div>
          <button type="button" onClick={reset} disabled={!hasFilters} className="btn-outline w-full">{t('shop.clear')}</button>
        </aside>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">{t('shop.results', { n: data.total })}</p>
            <div className="flex items-center gap-2">
              <label htmlFor="sort" className="text-sm text-muted">{t('shop.sort')}</label>
              <select id="sort" value={filters.sort} onChange={(e) => setParam('sort', e.target.value === 'newest' ? '' : e.target.value)} className="input !w-auto">
                <option value="newest">{t('shop.newest')}</option>
                <option value="price_asc">{t('shop.priceAsc')}</option>
                <option value="price_desc">{t('shop.priceDesc')}</option>
              </select>
            </div>
          </div>
          {data.demo && <p className="mt-3 text-sm text-muted">{t('shop.demoNotice')}</p>}

          <div className="mt-6">
            {data.error && (
              <div className="border border-line bg-white p-6 text-center">
                <p>{t('common.error')}</p>
                <button type="button" className="btn-primary mt-3" onClick={() => setRetry((r) => r + 1)}>{t('common.retry')}</button>
              </div>
            )}
            {!data.error && data.loading && data.products.length === 0 && <p className="text-muted">{t('common.loading')}</p>}
            {!data.error && !data.loading && data.products.length === 0 && (
              <div className="py-16 text-center"><h2 className="text-base font-bold">{t('shop.empty')}</h2><p className="mt-2 text-muted">{t('shop.emptyText')}</p></div>
            )}
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 xl:grid-cols-3">
              {data.products.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
            {data.products.length < data.total && (
              <div className="mt-10 text-center">
                <button type="button" disabled={data.loading} className="btn-outline" onClick={() => setPageState({ key, page: page + 1 })}>{data.loading ? t('common.loading') : t('shop.loadMore')}</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
