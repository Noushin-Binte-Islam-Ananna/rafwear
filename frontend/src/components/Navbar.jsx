import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react'
import Logo from './Logo.jsx'
import LanguageSwitcher from './LanguageSwitcher.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const links = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/shop', key: 'nav.shop', end: true },
  { to: '/shop/shirts', key: 'nav.shirts' },
  { to: '/shop/t-shirts', key: 'nav.tshirts' },
  { to: '/shop/jackets', key: 'nav.jackets' },
  { to: '/shop/hoodies', key: 'nav.hoodies' },
]

export default function Navbar() {
  const { t, num } = useLanguage()
  const { count, openDrawer } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [mobileSearch, setMobileSearch] = useState(false)
  const [q, setQ] = useState('')

  const iconBtn = 'relative inline-flex h-11 w-11 items-center justify-center rounded-[2px] text-white transition-colors hover:bg-white/10'
  const navLink = ({ isActive }) => `border-b-2 py-2 text-sm font-medium transition-colors ${isActive ? 'border-white text-white' : 'border-transparent text-white/70 hover:text-white'}`

  const submit = (e) => {
    e.preventDefault()
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`)
    setMobileSearch(false); setOpen(false)
  }
  const searchForm = (id) => (
    <form onSubmit={submit} role="search" className="w-full">
      <label htmlFor={id} className="sr-only">{t('nav.search')}</label>
      <input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('nav.search')} className="input !min-h-10 !border-white/30" />
    </form>
  )

  return (
    <header className="sticky top-0 z-40 bg-primary text-white">
      <div className="container-page flex h-16 items-center gap-3">
        <button type="button" className={`${iconBtn} lg:hidden`} onClick={() => setOpen((v) => !v)}
          aria-label={open ? t('nav.closeMenu') : t('nav.openMenu')} aria-expanded={open} aria-controls="mobile-menu">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        <Logo />
        <div className="mx-auto hidden w-full max-w-md md:block">{searchForm('nav-search')}</div>
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <div className="hidden sm:block"><LanguageSwitcher /></div>
          <button type="button" className={`${iconBtn} md:hidden`} onClick={() => setMobileSearch((v) => !v)} aria-label={t('nav.search')} aria-expanded={mobileSearch}><Search size={20} /></button>
          <Link to={user ? '/account' : '/login'} className={`${iconBtn} hidden sm:inline-flex`} aria-label={user ? t('nav.account') : t('nav.login')}><User size={20} /></Link>
          <button type="button" onClick={openDrawer} className={iconBtn} aria-label={`${t('nav.cart')} (${count})`}>
            <ShoppingBag size={20} />
            {count > 0 && <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-clay px-1 text-[11px] font-bold text-primary">{num(count)}</span>}
          </button>
        </div>
      </div>

      <nav className="container-page hidden gap-7 border-t border-white/15 lg:flex" aria-label="Main">
        {links.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={navLink}>{t(l.key)}</NavLink>)}
      </nav>

      {mobileSearch && <div className="container-page pb-3 md:hidden">{searchForm('nav-search-m')}</div>}

      {open && (
        <div id="mobile-menu" className="border-t border-white/15 px-4 pb-5 pt-3 lg:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} onClick={() => setOpen(false)}
                className={({ isActive }) => `border-b border-white/15 py-3 text-base font-medium ${isActive ? 'text-white' : 'text-white/70'}`}>{t(l.key)}</NavLink>
            ))}
            <Link to={user ? '/account' : '/login'} onClick={() => setOpen(false)} className="border-b border-white/15 py-3 text-base font-medium text-white/70">
              {user ? t('nav.account') : t('nav.login')}
            </Link>
          </nav>
          <div className="mt-4 sm:hidden"><LanguageSwitcher /></div>
        </div>
      )}
    </header>
  )
}
