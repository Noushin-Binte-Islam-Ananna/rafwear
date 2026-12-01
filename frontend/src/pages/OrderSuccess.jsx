import { Link, Navigate, useLocation } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { usePageTitle } from '../utils/helpers.js'

export default function OrderSuccess() {
  const { state } = useLocation()
  const { t, money } = useLanguage()
  const { user } = useAuth()
  usePageTitle(t('checkout.successTitle'))
  if (!state?.orderNumber) return <Navigate to="/" replace />
  return (
    <div className="container-page py-20 text-center">
      <h1 className="text-xl font-bold sm:text-2xl">{t('checkout.successTitle')}</h1>
      <p className="mt-3 text-ink">{t('checkout.successText')}</p>
      <p className="mt-6 text-sm text-muted">{t('checkout.orderNumber')}</p>
      <p className="text-2xl font-bold tracking-wider">{state.orderNumber}</p>
      <p className="mt-2">{t('cart.total')}: <strong>{money(state.total)}</strong></p>
      {!user && <p className="mt-4 text-sm text-muted">{t('checkout.loginHint')}</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {user && <Link to="/account/orders" className="btn-outline">{t('checkout.viewOrders')}</Link>}
        <Link to="/shop" className="btn-primary">{t('cart.continue')}</Link>
      </div>
    </div>
  )
}
