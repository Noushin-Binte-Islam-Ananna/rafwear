import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../services/api.js'
import { useSettings } from '../context/SettingsContext.jsx'
import Logo from '../components/Logo.jsx'
import { Card, Field, Notice, ORDER_STATUSES, PAYMENT_STATUSES, Title, apiMessage, fmtDate, money } from './ui.jsx'

const CHIPS = ['', ...ORDER_STATUSES]

export function Orders() {
  const [status, setStatus] = useState('')
  const [list, setList] = useState([])
  const [msg, setMsg] = useState({ type: 'ok', text: '' })
  const load = () => api.get('/admin/orders', { params: status ? { status } : {} }).then((r) => setList(r.data.orders)).catch((e) => setMsg({ type: 'err', text: apiMessage(e) }))
  useEffect(() => { load() }, [status])

  // Changing the status saves immediately (cancelling returns the items to stock)
  const change = async (o, order_status) => {
    try { await api.patch(`/admin/orders/${o.id}`, { order_status }); setMsg({ type: 'ok', text: `${o.order_number} is now ${order_status}` }); load() }
    catch (e) { setMsg({ type: 'err', text: apiMessage(e) }); load() }
  }
  return (
    <>
      <Title>Orders</Title>
      <Notice type={msg.type}>{msg.text}</Notice>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {CHIPS.map((s) => <button key={s || 'all'} type="button" className="chip capitalize" aria-pressed={status === s} onClick={() => setStatus(s)}>{s || 'All'}</button>)}
      </div>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="text-muted"><tr><th className="pb-2">Order</th><th>Customer</th><th>Phone</th><th>Address</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th /></tr></thead>
          <tbody>
            {list.map((o) => (
              <tr key={o.id} className="border-t border-line align-top">
                <td className="py-2"><Link className="font-bold underline" to={`/admin/orders/${o.id}`}>{o.order_number}</Link><span className="block text-xs text-muted">{fmtDate(o.created_at)}</span></td>
                <td>{o.customer_name}</td><td>{o.phone}</td>
                <td className="max-w-[200px]">{o.address}, {o.district}</td>
                <td className="max-w-[220px] text-xs">{o.items_text}</td>
                <td className="whitespace-nowrap font-bold">{money(o.total)}</td>
                <td>{o.payment_method === 'cod' ? 'COD' : 'Online'}<span className="block text-xs text-muted">{o.payment_status}</span></td>
                <td><select aria-label={`Status of ${o.order_number}`} className="input !min-h-9 !w-auto capitalize" value={o.order_status} onChange={(e) => change(o, e.target.value)}>{ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></td>
                <td><Link to={`/admin/orders/${o.id}/invoice`} className="btn-outline !min-h-9 !px-3">Invoice</Link></td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan="9" className="py-4 text-muted">No orders.</td></tr>}
          </tbody>
        </table>
      </Card>
    </>
  )
}

export function OrderDetail() {
  const { id } = useParams()
  const [o, setO] = useState(null)
  const [f, setF] = useState({})
  const [msg, setMsg] = useState({ type: 'ok', text: '' })
  const load = () => api.get(`/admin/orders/${id}`).then((r) => { setO(r.data.order); setF({ order_status: r.data.order.order_status, payment_status: r.data.order.payment_status, courier_name: r.data.order.courier_name || '', tracking_code: r.data.order.tracking_code || '' }) }).catch((e) => setMsg({ type: 'err', text: apiMessage(e) }))
  useEffect(() => { load() }, [id])
  const save = async (e) => {
    e.preventDefault()
    try { await api.patch(`/admin/orders/${id}`, { ...f, courier_name: f.courier_name || null, tracking_code: f.tracking_code || null }); setMsg({ type: 'ok', text: 'Saved' }); load() }
    catch (x) { setMsg({ type: 'err', text: apiMessage(x) }) }
  }
  if (!o) return <><Title>Order</Title><Notice type={msg.type}>{msg.text}</Notice></>
  return (
    <>
      <Title action={<Link to={`/admin/orders/${id}/invoice`} className="btn-outline">Invoice</Link>}>Order {o.order_number}</Title>
      <Notice type={msg.type}>{msg.text}</Notice>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-2 text-sm">Customer &amp; delivery</h2>
          <p className="text-sm">{o.customer_name}<br />{o.phone}{o.email && <><br />{o.email}</>}<br />{o.address}, {o.district}</p>
          {o.notes && <p className="mt-2 text-sm text-muted">Note: {o.notes}</p>}
          <p className="mt-2 text-xs text-muted">Placed {fmtDate(o.created_at)} · {o.payment_method === 'cod' ? 'Cash on Delivery' : 'Online'}</p>
        </Card>
        <Card>
          <form onSubmit={save} className="space-y-3">
            <h2 className="text-sm">Update order</h2>
            <Field label="Order status"><select className="input capitalize" value={f.order_status} onChange={(e) => setF({ ...f, order_status: e.target.value })}>{ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Payment status"><select className="input capitalize" value={f.payment_status} onChange={(e) => setF({ ...f, payment_status: e.target.value })}>{PAYMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Courier"><input className="input" value={f.courier_name} onChange={(e) => setF({ ...f, courier_name: e.target.value })} /></Field>
            <Field label="Tracking code"><input className="input" value={f.tracking_code} onChange={(e) => setF({ ...f, tracking_code: e.target.value })} /></Field>
            <p className="text-xs text-muted">Cancelling an order returns its items to stock. A cancelled order cannot be reopened.</p>
            <button type="submit" className="btn-primary">Save</button>
          </form>
        </Card>
      </div>
      <Card className="mt-6 overflow-x-auto">
        <h2 className="mb-2 text-sm">Items</h2>
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead className="text-muted"><tr><th className="pb-2">Product</th><th>Variant</th><th>Unit</th><th>Qty</th><th>Total</th></tr></thead>
          <tbody>{o.items.map((i) => <tr key={i.id} className="border-t border-line"><td className="py-2">{i.product_name_en}</td><td>{i.size} / {i.color}</td><td>{money(i.unit_price)}</td><td>{i.quantity}</td><td>{money(i.line_total)}</td></tr>)}</tbody>
        </table>
        <p className="mt-3 text-right text-sm">Subtotal {money(o.subtotal)} · Delivery {money(o.delivery_fee)} · <strong>Total {money(o.total)}</strong></p>
      </Card>
    </>
  )
}

// Printable invoice: use the browser's Print button (or "Save as PDF")
export function Invoice() {
  const { id } = useParams()
  const { contact } = useSettings()
  const [o, setO] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => { api.get(`/admin/orders/${id}`).then((r) => setO(r.data.order)).catch((e) => setErr(apiMessage(e))) }, [id])
  if (!o) return <Notice type="err">{err || 'Loading...'}</Notice>
  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-4 flex gap-3"><button type="button" className="btn-primary" onClick={() => window.print()}>Print invoice</button><Link to="/admin/orders" className="btn-outline">Back</Link></div>
      <div className="border border-line bg-white p-8 print:border-0 print:p-0">
        <div className="flex items-start justify-between gap-4">
          <div className="inline-block bg-primary px-4 py-3" style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}><Logo /></div>
          <div className="text-right text-sm"><p className="font-display text-lg font-bold">INVOICE</p><p>{o.order_number}</p><p className="text-muted">{fmtDate(o.created_at)}</p></div>
        </div>
        <div className="mt-6 grid gap-6 text-sm sm:grid-cols-2">
          <div><p className="text-xs text-muted">Bill to</p><p className="font-bold">{o.customer_name}</p><p>{o.phone}</p><p>{o.address}, {o.district}</p></div>
          <div><p className="text-xs text-muted">From</p><p className="font-bold">RAFWEAR</p><p>{contact.phone}</p><p>{contact.email}</p></div>
        </div>
        <table className="mt-6 w-full text-left text-sm">
          <thead className="border-b border-primary"><tr><th className="py-2">Item</th><th>Size / Color</th><th className="text-right">Price</th><th className="text-right">Qty</th><th className="text-right">Total</th></tr></thead>
          <tbody>{o.items.map((i) => <tr key={i.id} className="border-b border-line"><td className="py-2">{i.product_name_en}</td><td>{i.size} / {i.color}</td><td className="text-right">{money(i.unit_price)}</td><td className="text-right">{i.quantity}</td><td className="text-right">{money(i.line_total)}</td></tr>)}</tbody>
        </table>
        <dl className="ml-auto mt-4 w-full max-w-xs space-y-1 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(o.subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Delivery</dt><dd>{money(o.delivery_fee)}</dd></div>
          <div className="flex justify-between border-t border-primary pt-1 text-base font-bold"><dt>Total</dt><dd>{money(o.total)}</dd></div>
          <div className="flex justify-between text-xs text-muted"><dt>Payment</dt><dd>{o.payment_method === 'cod' ? 'Cash on Delivery' : 'Online'} · {o.payment_status}</dd></div>
        </dl>
        <p className="mt-8 text-center text-xs text-muted">Wear Your Identity. · Less Noise. More Class.</p>
      </div>
    </div>
  )
}
