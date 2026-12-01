import { useEffect, useState } from 'react'
import api from '../services/api.js'
import { Card, Field, Notice, Title, apiMessage } from './ui.jsx'

export default function Coupons() {
  const [list, setList] = useState([])
  const [f, setF] = useState({ code: '', percent: '' })
  const [msg, setMsg] = useState({ type: 'ok', text: '' })
  const load = () => api.get('/admin/coupons').then((r) => setList(r.data.coupons)).catch((e) => setMsg({ type: 'err', text: apiMessage(e) }))
  useEffect(() => { load() }, [])
  const create = async (e) => {
    e.preventDefault()
    try { await api.post('/admin/coupons', { code: f.code, percent: Number(f.percent) }); setF({ code: '', percent: '' }); setMsg({ type: 'ok', text: 'Coupon created' }); load() }
    catch (x) { setMsg({ type: 'err', text: x.response?.data?.code === 'DUPLICATE' ? 'That code already exists' : x.response?.data?.fields ? 'Code: 3-40 letters/numbers. Percent: 1-100.' : apiMessage(x) }) }
  }
  const toggle = async (c) => { await api.patch(`/admin/coupons/${c.id}`, { active: !c.active }).catch((e) => setMsg({ type: 'err', text: apiMessage(e) })); load() }
  const del = async (c) => { if (confirm(`Delete coupon ${c.code}?`)) { await api.delete(`/admin/coupons/${c.id}`).catch((e) => setMsg({ type: 'err', text: apiMessage(e) })); load() } }
  return (
    <>
      <Title>Coupons</Title>
      <p className="mb-4 border border-line bg-white p-3 text-sm">Heads up: coupons are saved here but <strong>not applied at checkout yet</strong>. Wiring them in needs a small checkout change (see the TODO in <code>backend/src/routes/orders.js</code>).</p>
      <Notice type={msg.type}>{msg.text}</Notice>
      <Card className="mb-6">
        <form onSubmit={create} className="grid gap-3 sm:grid-cols-[1fr_140px_auto] sm:items-end">
          <Field label="Code"><input required className="input uppercase" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="EID10" /></Field>
          <Field label="Percent off"><input required type="number" min="1" max="100" className="input" value={f.percent} onChange={(e) => setF({ ...f, percent: e.target.value })} /></Field>
          <button type="submit" className="btn-primary">Create</button>
        </form>
      </Card>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-sm">
          <thead className="text-muted"><tr><th className="pb-2">Code</th><th>Percent</th><th>Active</th><th /></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id} className="border-t border-line">
                <td className="py-2 font-bold">{c.code}</td><td>{c.percent}%</td>
                <td><button type="button" role="switch" aria-checked={c.active} aria-label={`Active: ${c.code}`} onClick={() => toggle(c)} className={`relative h-6 w-11 rounded-full border border-primary ${c.active ? 'bg-primary' : 'bg-white'}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full transition-all ${c.active ? 'left-6 bg-white' : 'left-0.5 bg-primary'}`} /></button></td>
                <td className="text-right"><button type="button" className="text-danger underline" onClick={() => del(c)}>Delete</button></td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan="4" className="py-4 text-muted">No coupons yet.</td></tr>}
          </tbody>
        </table>
      </Card>
    </>
  )
}
