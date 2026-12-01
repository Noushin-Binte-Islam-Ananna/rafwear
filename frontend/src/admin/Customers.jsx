import { useEffect, useState } from 'react'
import api from '../services/api.js'
import { Card, Notice, Title, apiMessage, money } from './ui.jsx'

// Bangladesh numbers: 01XXXXXXXXX -> +8801XXXXXXXXX
const intl = (phone) => { const d = String(phone).replace(/\D/g, ''); return d.startsWith('880') ? d : `88${d}` }

export default function Customers() {
  const [list, setList] = useState([])
  const [err, setErr] = useState('')
  useEffect(() => { api.get('/admin/customers').then((r) => setList(r.data.customers)).catch((e) => setErr(apiMessage(e))) }, [])
  return (
    <>
      <Title>Customers</Title>
      <Notice type="err">{err}</Notice>
      <p className="mb-3 text-sm text-muted">Built from orders, grouped by phone number. Spent excludes cancelled orders.</p>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="text-muted"><tr><th className="pb-2">Name</th><th>Phone</th><th>Orders</th><th>Total spent</th><th /></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.phone} className="border-t border-line">
                <td className="py-2">{c.name}</td><td>{c.phone}</td><td>{c.orders}</td><td className="font-bold">{money(c.spent)}</td>
                <td className="space-x-3 whitespace-nowrap text-right">
                  <a className="underline" href={`tel:+${intl(c.phone)}`}>Call</a>
                  <a className="underline" href={`https://wa.me/${intl(c.phone)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan="5" className="py-4 text-muted">No customers yet.</td></tr>}
          </tbody>
        </table>
      </Card>
    </>
  )
}
