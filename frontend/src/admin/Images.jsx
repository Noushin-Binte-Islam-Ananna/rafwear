import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import api from '../services/api.js'
import { Card, Notice, Title, apiMessage, uploadImage } from './ui.jsx'

export default function Images() {
  const [files, setFiles] = useState([])
  const [msg, setMsg] = useState({ type: 'ok', text: '' })
  const load = () => api.get('/admin/uploads').then((r) => setFiles(r.data.files)).catch((e) => setMsg({ type: 'err', text: apiMessage(e) }))
  useEffect(() => { load() }, [])
  const onFiles = async (e) => {
    for (const f of e.target.files) { try { await uploadImage(f) } catch (x) { setMsg({ type: 'err', text: apiMessage(x) }) } }
    e.target.value = ''; load()
  }
  const del = async (url) => {
    if (!confirm('Delete this image file? Products or settings using it will show a placeholder.')) return
    await api.delete(`/admin/uploads/${url.split('/').pop()}`).catch((x) => setMsg({ type: 'err', text: apiMessage(x) }))
    load()
  }
  return (
    <>
      <Title>Images</Title>
      <Notice type={msg.type}>{msg.text}</Notice>
      <Card className="mb-6"><label className="label" htmlFor="up">Upload images (JPG, PNG, WebP, max 5 MB each)</label><input id="up" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={onFiles} /></Card>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {files.map((u) => (
          <li key={u} className="rounded-[2px] bg-white p-2 border border-line">
            <img src={u} alt="" loading="lazy" className="aspect-square w-full rounded object-cover" />
            <div className="mt-2 flex items-center justify-between gap-2">
              <button type="button" className="truncate text-xs underline" onClick={() => navigator.clipboard?.writeText(u)}>Copy URL</button>
              <button type="button" aria-label="Delete" className="text-danger" onClick={() => del(u)}><Trash2 size={15} /></button>
            </div>
          </li>
        ))}
        {files.length === 0 && <li className="text-muted">No uploaded images yet.</li>}
      </ul>
    </>
  )
}
