import { Link, NavLink, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Logo from '../components/Logo.jsx'

const nav = [
  ['/admin', 'Dashboard', true], ['/admin/products', 'Products'], ['/admin/orders', 'Orders'], ['/admin/customers', 'Customers'],
  ['/admin/coupons', 'Coupons'], ['/admin/categories', 'Categories'], ['/admin/images', 'Images'], ['/admin/settings', 'Settings'],
]

// Black sidebar + clay main area. On phones the sidebar becomes a wrapped row across the top.
export default function AdminLayout() {
  const { user, loading, logout } = useAuth()
  if (loading) return <p className="p-10 text-muted">Loading...</p>
  // The real protection is on the server (every /api/admin route checks the role). This only hides the UI.
  if (!user || user.role !== 'admin') return <Navigate to="/admin/login" replace />

  const link = ({ isActive }) => `block rounded-[2px] px-3 py-2 text-sm font-medium ${isActive ? 'bg-clay text-primary' : 'text-white/80 hover:bg-white/10'}`
  return (
    <div className="min-h-screen lg:flex">
      <aside className="no-print bg-primary p-4 text-white lg:min-h-screen lg:w-60 lg:shrink-0">
        <div className="flex items-center justify-between lg:block"><Logo /><span className="text-xs text-white/60 lg:mt-1 lg:block">Admin</span></div>
        <nav className="mt-4 flex flex-wrap gap-1 lg:block lg:space-y-1" aria-label="Admin">
          {nav.map(([to, label, end]) => <NavLink key={to} to={to} end={end} className={link}>{label}</NavLink>)}
          <button type="button" onClick={logout} className="block rounded-[2px] px-3 py-2 text-left text-sm font-medium text-white/80 hover:bg-white/10 lg:w-full">Log out</button>
        </nav>
        <Link to="/" className="mt-4 hidden text-sm text-white/60 hover:text-white lg:block">View store</Link>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-8"><Outlet /></main>
    </div>
  )
}
