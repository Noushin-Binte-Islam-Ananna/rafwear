import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api.js'
import { Card, Notice, Title, apiMessage, fmtDate, money } from './ui.jsx'

// last 7 calendar days ending on `today` (YYYY-MM-DD from the server)
function lastSeven(today, rows) {
  const by = Object.fromEntries(rows.map((r) => [r.d, Number(r.revenue)]))
  const [y, m, d] = today.split('-').map(Number)
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(Date.UTC(y, m - 1, d - (6 - i)))
    const key = dt.toISOString().slice(0, 10)
    return { key, label: dt.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }), value: by[key] || 0 }
  })
}

export default function Dashboard() {
  const [s, setS] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => { api.get('/admin/stats').then((r) => setS(r.data)).catch((e) => setErr(apiMessage(e))) }, [])
  if (!s) return <><Title>Dashboard</Title><Notice type="err">{err}</Notice></>

  const days = lastSeven(s.today, s.last7Days)
  const maxDay = Math.max(1, ...days.map((d) => d.value))
  const totalStatus = Math.max(1, s.statusBreakdown.reduce((n, r) => n + r.n, 0))
  const kpi = [['Revenue', money(s.revenue)], ['Orders', s.totalOrders], ['Average order value', money(s.averageOrderValue)], ['Pending orders', s.pendingOrders]]

  return (
    <>
      <Title>Dashboard</Title>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpi.map(([label, value]) => <Card key={label}><p className="text-sm text-muted">{label}</p><p className="mt-1 font-display text-2xl font-bold">{value}</p></Card>)}
      </div>
      <p className="mt-2 text-xs text-muted">Revenue excludes cancelled orders. Cash on Delivery counts as revenue when the order is placed, and as paid only when you mark it paid.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-sm">Revenue, last 7 days</h2>
          <div className="flex h-40 items-end gap-2" role="img" aria-label={`Revenue per day: ${days.map((d) => `${d.label} ${money(d.value)}`).join(', ')}`}>
            {days.map((d) => (
              <div key={d.key} className="flex h-full flex-1 flex-col justify-end text-center" title={`${d.label}: ${money(d.value)}`}>
                <div className="bg-primary" style={{ height: `${Math.max(d.value ? 4 : 1, (d.value / maxDay) * 100)}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-2">{days.map((d) => <span key={d.key} className="flex-1 text-center text-xs text-muted">{d.label}</span>)}</div>
        </Card>

        <Card>
          <h2 className="mb-4 text-sm">Orders by status</h2>
          {s.statusBreakdown.length === 0 && <p className="text-sm text-muted">No orders yet.</p>}
          <ul className="space-y-3">
            {s.statusBreakdown.map((r) => (
              <li key={r.status}>
                <div className="flex justify-between text-sm"><span className="capitalize">{r.status}</span><span>{r.n}</span></div>
                <div className="mt-1 h-1.5 bg-line"><div className="h-1.5 bg-primary" style={{ width: `${(r.n / totalStatus) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="mb-4 text-sm">Top 5 products (units sold)</h2>
          {s.topProducts.length === 0 && <p className="text-sm text-muted">No sales yet.</p>}
          <ol className="space-y-2 text-sm">
            {s.topProducts.map((p, i) => <li key={p.name_en + i} className="flex justify-between gap-3"><span>{i + 1}. {p.name_en}</span><strong>{p.units}</strong></li>)}
          </ol>
        </Card>

        <Card>
          <h2 className="mb-4 text-sm">Low stock (under 10) <span className={s.lowStock.length ? 'text-danger' : 'text-muted'}>· {s.lowStock.length}</span></h2>
          {s.lowStock.length === 0 && <p className="text-sm text-muted">Nothing is running low.</p>}
          <ul className="max-h-56 space-y-2 overflow-y-auto text-sm">
            {s.lowStock.map((v, i) => (
              <li key={i} className="flex justify-between gap-3"><Link to={`/admin/products/${v.id}`} className="underline">{v.name_en} <span className="text-muted">({v.size}/{v.color})</span></Link><strong className="text-danger">{v.stock}</strong></li>
            ))}
          </ul>
        </Card>
      </div>

      <h2 className="mb-3 mt-8 text-sm">Recent orders</h2>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead className="text-muted"><tr><th className="pb-2">Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>
            {s.recentOrders.map((o) => (
              <tr key={o.id} className="border-t border-line"><td className="py-2"><Link className="underline" to={`/admin/orders/${o.id}`}>{o.order_number}</Link></td><td>{o.customer_name}</td><td>{money(o.total)}</td><td>{o.order_status}</td><td>{fmtDate(o.created_at)}</td></tr>
            ))}
            {s.recentOrders.length === 0 && <tr><td colSpan="5" className="py-4 text-muted">No orders yet.</td></tr>}
          </tbody>
        </table>
      </Card>
    </>
  )
}
