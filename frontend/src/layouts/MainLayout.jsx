import { Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import AnnouncementBar from '../components/AnnouncementBar.jsx'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import CartDrawer from '../components/CartDrawer.jsx'
import FloatingContact from '../components/FloatingContact.jsx'
import { useCart } from '../context/CartContext.jsx'

// Customer storefront only. There are no admin links anywhere in this layout.
export default function MainLayout() {
  const { pathname } = useLocation()
  const { closeDrawer } = useCart()
  useEffect(() => { window.scrollTo(0, 0); closeDrawer() }, [pathname, closeDrawer])
  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1"><Outlet /></main>
      <Footer />
      <CartDrawer />
      <FloatingContact />
    </div>
  )
}
