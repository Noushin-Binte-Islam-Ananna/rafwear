import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api.js'
import { productImage } from '../utils/helpers.js'
import { Card, Notice, Title, apiMessage, money } from './ui.jsx'

function StockCell({ p, onError }) {
  const single = p.variants.length === 1
  const total = p.variants.reduce((n, v) => n + v.stock, 0)
  const [val, setVal] = useState(String(total))
  useEffect(() => setVal(String(total)), [total])
  if (!single) return <span title="Edit stock per size in the product form">{total} <span className="text-xs text-muted">({p.variants.length} variants)</span></span>
  const save = async () => {
    const n = Number(val)
    if (!Number.isInteger(n) || n < 0 || n === total) { setVal(String(total)); return }
    try { await api.patch(`/admin/products/${p.id}/quick`, { stock: n }) } catch (e) { onError(apiMessage(e)); setVal(String(total)) }
  }
  return <input aria-label={`Stock for ${p.name_en}`} type="number" min="0" className="input !min-h-9 !w-20" value={val} onChange={(e) => setVal(e.target.value)} onBlur={save} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
}

export default function Products() {
  const [list, setList] = useState([])
  const [q, setQ] = useState('')
  const [err, setErr] = useState('')
  const load = () => api.get('/admin/products').then((r) => setList(r.data.products)).catch((e) => setErr(apiMessage(e)))
  useEffect(() => { load() }, [])

  const shown = useMemo(() => list.filter((p) => p.status !== 'archived' && `${p.name_en} ${p.name_bn}`.toLowerCase().includes(q.toLowerCase())), [list, q])

  const toggle = async (p) => {
    const status = p.status === 'published' ? 'draft' : 'published'
    try { await api.patch(`/admin/products/${p.id}/quick`, { status }); setList((l) => l.map((x) => (x.id === p.id ? { ...x, status } : x))) } catch (e) { setErr(apiMessage(e)) }
  }
  const del = async (p) => {
    if (!confirm(`Delete "${p.name_en}"? It disappears from the store. Past orders keep their details.`)) return
    await api.delete(`/admin/products/${p.id}`).catch((e) => setErr(apiMessage(e)))
    load()
  }

  return (
    <>
      <Title action={<Link to="/admin/products/new" className="btn-primary">Add product</Link>}>Products</Title>
      <Notice type="err">{err}</Notice>
      <div className="mb-4 max-w-sm"><label htmlFor="pq" className="sr-only">Search products</label><input id="pq" type="search" className="input" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-muted"><tr><th className="pb-2">Image</th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Visible</th><th /></tr></thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.id} className="border-t border-line align-middle">
                <td className="py-2"><img src={productImage(p)} alt={p.name_en} className="h-14 w-11 border border-line object-cover" /></td>
                <td>{p.name_en}<span className="block text-xs text-muted">{p.name_bn}</span>{p.isDemo && <span className="badge mt-1 border border-line text-muted">demo</span>}</td>
                <td>{p.category_name_en}</td>
                <td>{p.salePrice != null && p.salePrice < p.price ? <><strong>{money(p.salePrice)}</strong> <span className="text-muted line-through">{money(p.price)}</span></> : <strong>{money(p.price)}</strong>}</td>
                <td><StockCell p={p} onError={setErr} /></td>
                <td>
                  <button type="button" role="switch" aria-checked={p.status === 'published'} aria-label={`Visible in store: ${p.name_en}`} onClick={() => toggle(p)}
                    className={`relative h-6 w-11 rounded-full border border-primary transition-colors ${p.status === 'published' ? 'bg-primary' : 'bg-white'}`}>
                    <span className={`absolute top-0.5 h-4 w-4 rounded-full transition-all ${p.status === 'published' ? 'left-6 bg-white' : 'left-0.5 bg-primary'}`} />
                  </button>
                </td>
                <td className="space-x-3 whitespace-nowrap text-right"><Link className="underline" to={`/admin/products/${p.id}`}>Edit</Link><button type="button" className="text-danger underline" onClick={() => del(p)}>Delete</button></td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan="7" className="py-4 text-muted">No products.</td></tr>}
          </tbody>
        </table>
      </Card>
    </>
  )
}
