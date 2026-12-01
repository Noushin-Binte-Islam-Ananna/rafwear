import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Minus, Plus, X } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useSettings } from '../context/SettingsContext.jsx'
import { ASSETS } from '../config/assets.js'
import ProductImage from './ProductImage.jsx'

// Slide-in cart from the right. Opens from the header cart button and after "Add to cart".
export default function CartDrawer() {
  const { t, tr, money } = useLanguage()
  const { items, subtotal, setQuantity, remove, drawerOpen, closeDrawer } = useCart()
  const { settings } = useSettings()
  const navigate = useNavigate()
  const closeRef = useRef(null)

  useEffect(() => {
    if (!drawerOpen) return
    closeRef.current?.focus()
    const onKey = (e) => { if (e.key === 'Escape') closeDrawer() }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [drawerOpen, closeDrawer])

  if (!drawerOpen) return null

  const freeOver = Number(settings.free_delivery_over) || 0
  const feeA = Number(settings.delivery_fee_dhaka) || 0
  const feeB = Number(settings.delivery_fee_outside) || 0
  const blocked = items.some((i) => i.unavailable || i.stock <= 0)
  const unlocked = freeOver > 0 && subtotal >= freeOver

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={t('cart.title')}>
      <button type="button" className="absolute inset-0 h-full w-full cursor-default bg-black/50" onClick={closeDrawer} aria-label={t('store.close')} tabIndex={-1} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-base font-bold">{t('cart.title')}</h2>
          <button ref={closeRef} type="button" onClick={closeDrawer} aria-label={t('store.close')} className="inline-flex h-11 w-11 items-center justify-center hover:bg-clay"><X size={20} /></button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <p className="font-bold">{t('cart.empty')}</p>
            <p className="mt-1 text-sm text-muted">{t('cart.emptyText')}</p>
            <Link to="/shop" onClick={closeDrawer} className="btn-primary mt-5">{t('cart.continue')}</Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {items.map((i) => (
                <li key={i.variantId} className="flex gap-3 py-4">
                  <Link to={`/product/${i.slug}`} onClick={closeDrawer} className="h-24 w-[72px] shrink-0 overflow-hidden rounded-[2px] border border-line bg-white">
                    <ProductImage src={i.image || ASSETS.productPlaceholder(i.categorySlug)} alt="" className="h-full w-full object-cover" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex justify-between gap-2">
                      <div className="min-w-0"><p className="truncate text-sm font-bold">{tr(i, 'name')}</p><p className="text-xs text-muted">{i.size} · {t(`colors.${i.color}`)}</p></div>
                      <p className="text-sm font-bold">{money(i.price * i.quantity)}</p>
                    </div>
                    {i.unavailable && <p className="text-xs text-danger">{t('cart.unavailable')}</p>}
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="inline-flex items-center border border-line">
                        <button type="button" className="inline-flex h-9 w-9 items-center justify-center disabled:opacity-40" aria-label={t('cart.decrease')} disabled={i.quantity <= 1} onClick={() => setQuantity(i.variantId, i.quantity - 1)}><Minus size={14} /></button>
                        <span className="w-8 text-center text-sm" aria-live="polite">{i.quantity}</span>
                        <button type="button" className="inline-flex h-9 w-9 items-center justify-center disabled:opacity-40" aria-label={t('cart.increase')} disabled={i.quantity >= Math.min(10, i.stock)} onClick={() => setQuantity(i.variantId, i.quantity + 1)}><Plus size={14} /></button>
                      </div>
                      <button type="button" onClick={() => remove(i.variantId)} className="min-h-9 text-xs text-muted underline hover:text-primary">{t('cart.remove')}</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-line px-5 py-4">
              {freeOver > 0 && (
                <div className="mb-3">
                  <p className="text-xs text-muted">{unlocked ? t('store.freeUnlocked') : t('store.freeAdd', { amount: money(freeOver - subtotal) })}</p>
                  <div className="mt-1 h-1 bg-line"><div className="h-1 bg-primary" style={{ width: `${Math.min(100, (subtotal / freeOver) * 100)}%` }} /></div>
                </div>
              )}
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between"><dt>{t('cart.subtotal')}</dt><dd className="font-bold">{money(subtotal)}</dd></div>
                <div className="flex justify-between"><dt>{t('cart.delivery')}</dt>
                  <dd className="text-muted">{unlocked ? money(0) : feeA || feeB ? t('store.deliveryRange', { min: money(Math.min(feeA, feeB)), max: money(Math.max(feeA, feeB)) }) : t('cart.deliveryAtCheckout')}</dd></div>
              </dl>
              <button type="button" disabled={blocked} onClick={() => { closeDrawer(); navigate('/checkout') }} className="btn-primary mt-4 w-full">{t('cart.checkout')}</button>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
