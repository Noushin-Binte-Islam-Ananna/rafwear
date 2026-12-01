import { useEffect, useState } from 'react'
import api from '../services/api.js'
import { getCategories } from '../services/catalog.js'
import { Card, Field, Notice, Title, apiMessage } from './ui.jsx'

export default function Categories() {
  const [cats, setCats] = useState([])
  const [msg, setMsg] = useState({ type: 'ok', text: '' })
  useEffect(() => { getCategories().then(setCats) }, [])
  const upd = (i, k, v) => setCats(cats.map((c, j) => (j === i ? { ...c, [k]: v } : c)))
  const save = async (c) => {
    try { await api.put(`/admin/categories/${c.id}`, { name_bn: c.name_bn, name_en: c.name_en, description_bn: c.description_bn || '', description_en: c.description_en || '' }); setMsg({ type: 'ok', text: `${c.name_en} saved` }) }
    catch (e) { setMsg({ type: 'err', text: apiMessage(e) }) }
  }
  return (
    <>
      <Title>Categories</Title>
      <Notice type={msg.type}>{msg.text}</Notice>
      <div className="grid gap-4 md:grid-cols-2">
        {cats.map((c, i) => (
          <Card key={c.id} className="space-y-3">
            <p className="text-xs text-muted">/{c.slug}</p>
            <Field label="Name (English)"><input className="input" value={c.name_en} onChange={(e) => upd(i, 'name_en', e.target.value)} /></Field>
            <Field label="Name (বাংলা)"><input className="input" value={c.name_bn} onChange={(e) => upd(i, 'name_bn', e.target.value)} /></Field>
            <Field label="Description (English)"><textarea rows={2} className="input" value={c.description_en || ''} onChange={(e) => upd(i, 'description_en', e.target.value)} /></Field>
            <Field label="Description (বাংলা)"><textarea rows={2} className="input" value={c.description_bn || ''} onChange={(e) => upd(i, 'description_bn', e.target.value)} /></Field>
            <button type="button" className="btn-primary" onClick={() => save(c)}>Save</button>
          </Card>
        ))}
      </div>
    </>
  )
}
