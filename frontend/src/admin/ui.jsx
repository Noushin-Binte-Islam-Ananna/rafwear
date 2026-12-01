import api from '../services/api.js'

export const money = (n) => `৳${Number(n || 0).toLocaleString('en-US')}`
export const fmtDate = (d) => new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
export const apiMessage = (e) => e.response?.data?.message || e.message || 'Something went wrong'

export function Title({ children, action }) {
  return <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-lg font-bold sm:text-xl">{children}</h1>{action}</div>
}
export const Card = ({ children, className = '' }) => <div className={`rounded-[2px] bg-white p-5 border border-line ${className}`}>{children}</div>
export const Notice = ({ type = 'ok', children }) => children ? <p role="status" className={`mb-4 rounded p-3 text-sm ${type === 'ok' ? 'bg-white border border-success text-success' : 'bg-white border border-danger text-danger'}`}>{children}</p> : null

export function Field({ label, children }) {
  return <label className="block"><span className="label">{label}</span>{children}</label>
}

export async function uploadImage(file) {
  const fd = new FormData()
  fd.append('image', file)
  const { data } = await api.post('/admin/upload', fd)
  return data.url
}

export const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']
export const PAYMENT_STATUSES = ['unpaid', 'pending', 'paid', 'failed', 'cancelled', 'refunded']
