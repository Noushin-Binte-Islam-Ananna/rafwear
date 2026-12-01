import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { validateCart } from '../services/catalog.js'
import ProductImage from '../components/ProductImage.jsx'
import { ASSETS } from '../config/assets.js'
import { usePageTitle } from '../utils/helpers.js'

export default function Cart() {
  const { t, tr, money } = useLanguage()
  const { items, subtotal, setQuantity, remove, sync } = useCart()
  const navigate = useNavigate()
  usePageTitle(t('cart.title'))

  // Ask the server for current prices and stock (display only; the server re-checks at checkout)
  useEffect(() => {
    const real = items.filter((i) => typeof i.variantId === 'number').map((i) => ({ variantId: i.variantId, quantity: i.quantity }))
    if (!real.length) return
    validateCart(real).then(sync).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (items.length === 0) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-lg font-bold sm:text-xl">{t('cart.empty')}</h1>
        <p className="mt-2 text-muted">{t('cart.emptyText')}</p>
        <Link to="/shop" className="btn-primary mt-6">{t('cart.continue')}</Link>
      </div>
    )
  }
  const blocked = items.some((i) => i.unavailable || i.stock <= 0)

  return (
    <div className="container-page py-10">
      <h1 className="text-xl font-bold sm:text-2xl">{t('cart.title')}</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_360px]">
        <ul className="divide-y divide-line border-y border-line">
          {items.map((i) => (
            <li key={i.variantId} className="flex gap-4 py-5">
              <Link to={`/product/${i.slug}`} className="h-28 w-24 shrink-0 overflow-hidden rounded bg-white">
                <ProductImage src={i.image || ASSETS.productPlaceholder(i.categorySlug)} alt="" className="h-full w-full object-cover" />
              </Link>
              <div className="flex flex-1 flex-col">
                <div className="flex justify-between gap-3">
                  <div>
                    <Link to={`/product/${i.slug}`} className="font-medium hover:underline">{tr(i, 'name')}</Link>
                    <p className="mt-0.5 text-sm text-muted">{i.size} · {t(`colors.${i.color}`)}</p>
                  </div>
                  <p className="font-bold">{money(i.price * i.quantity)}</p>
                </div>
                {i.unavailable && <p className="mt-1 text-sm text-danger">{t('cart.unavailable')}</p>}
                <div className="mt-auto flex items-center justify-between pt-3">
                  <div className="inline-flex items-center rounded-[2px] border border-line">
                    <button type="button" className="inline-flex h-10 w-10 items-center justify-center" aria-label={t('cart.decrease')} disabled={i.quantity <= 1} onClick={() => setQuantity(i.variantId, i.quantity - 1)}><Minus size={14} /></button>
                    <span className="w-8 text-center text-sm">{i.quantity}</span>
                    <button type="button" className="inline-flex h-10 w-10 items-center justify-center" aria-label={t('cart.increase')} disabled={i.quantity >= Math.min(10, i.stock)} onClick={() => setQuantity(i.variantId, i.quantity + 1)}><Plus size={14} /></button>
                  </div>
                  <button type="button" onClick={() => remove(i.variantId)} className="inline-flex min-h-10 items-center gap-1 text-sm text-muted hover:text-primary"><Trash2 size={15} />{t('cart.remove')}</button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="h-fit rounded-[2px] bg-white p-6">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between"><dt>{t('cart.subtotal')}</dt><dd className="font-bold">{money(subtotal)}</dd></div>
            <div className="flex justify-between"><dt>{t('cart.delivery')}</dt><dd className="text-muted">{t('cart.deliveryAtCheckout')}</dd></div>
          </dl>
          <button type="button" disabled={blocked} onClick={() => navigate('/checkout')} className="btn-primary mt-6 w-full">{t('cart.checkout')}</button>
          <Link to="/shop" className="mt-3 block text-center text-sm underline underline-offset-4">{t('cart.continue')}</Link>
        </aside>
      </div>
    </div>
  )
}
