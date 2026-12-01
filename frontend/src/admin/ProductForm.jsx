import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import api from '../services/api.js'
import { getCategories } from '../services/catalog.js'
import { Card, Field, Notice, Title, apiMessage, uploadImage } from './ui.jsx'

const empty = { category_name: '', slug: '', name_bn: '', name_en: '', description_bn: '', description_en: '', price: '', sale_price: '', is_featured: false, is_new: false, status: 'draft', variants: [], images: [] }
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export default function ProductForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [f, setF] = useState(empty)
  const [cats, setCats] = useState([])
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [slugTouched, setSlugTouched] = useState(!!id)
  const [quick, setQuick] = useState({ sizes: '', color: '', stock: 0 })
  const makeRows = () => {
    const sizes = [...new Set(quick.sizes.split(',').map((x) => x.trim().toUpperCase()).filter(Boolean))]
    if (!sizes.length || !quick.color.trim()) { setErr('Enter sizes (e.g. M, L, XL) and a color first.'); return }
    setErr('')
    const have = new Set(f.variants.map((v) => `${v.size}|${v.color}`.toLowerCase()))
    const add = sizes.filter((z) => !have.has(`${z}|${quick.color.trim()}`.toLowerCase())).map((size) => ({ size, color: quick.color.trim(), stock: Number(quick.stock) || 0 }))
    setF({ ...f, variants: [...f.variants, ...add] })
  }

  useEffect(() => { getCategories().then(setCats) }, [])
  useEffect(() => {
    if (!id) return
    api.get(`/admin/products/${id}`).then(({ data: { product: p } }) => setF({
      category_name: p.category_name_en, slug: p.slug, name_bn: p.name_bn, name_en: p.name_en, description_bn: p.description_bn || '', description_en: p.description_en || '',
      price: p.price, sale_price: p.salePrice ?? '', is_featured: p.isFeatured, is_new: p.isNew, status: p.status, variants: p.variants, images: p.images,
    })).catch((e) => setErr(apiMessage(e)))
  }, [id])

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const setVariant = (i, k, v) => setF({ ...f, variants: f.variants.map((x, j) => (j === i ? { ...x, [k]: v } : x)) })
  const moveImg = (i, d) => { const a = [...f.images]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setF({ ...f, images: a }) }

  const onFiles = async (e) => {
    setErr('')
    for (const file of e.target.files) {
      try { const url = await uploadImage(file); setF((cur) => ({ ...cur, images: [...cur.images, url] })) } catch (x) { setErr(apiMessage(x)) }
    }
    e.target.value = ''
  }

  const save = async (e) => {
    e.preventDefault(); setErr('')
    if (f.sale_price !== '' && Number(f.sale_price) >= Number(f.price)) { setErr('Sale price must be lower than the regular price.'); return }
    setBusy(true)
    const body = {
      ...f, price: Number(f.price), sale_price: f.sale_price === '' ? null : Number(f.sale_price),
      variants: f.variants.map((v) => ({ ...(v.id ? { id: v.id } : {}), size: v.size, color: v.color, stock: Number(v.stock) || 0 })),
    }
    try { id ? await api.put(`/admin/products/${id}`, body) : await api.post('/admin/products', body); navigate('/admin/products') }
    catch (x) { setErr(x.response?.data?.fields ? `Check these fields: ${Object.keys(x.response.data.fields).join(', ')}` : apiMessage(x)); setBusy(false) }
  }

  return (
    <>
      <Title>{id ? 'Edit product' : 'Add product'}</Title>
      <Notice type="err">{err}</Notice>
      <form onSubmit={save} className="space-y-6">
        <Card className="grid gap-4 sm:grid-cols-2">
          <Field label="Name (English)"><input required className="input" value={f.name_en} onChange={(e) => { setF({ ...f, name_en: e.target.value, slug: slugTouched ? f.slug : slugify(e.target.value) }) }} /></Field>
          <Field label="Name (বাংলা)"><input required className="input" value={f.name_bn} onChange={set('name_bn')} /></Field>
          <Field label="Description (English)"><textarea rows={4} className="input" value={f.description_en} onChange={set('description_en')} /></Field>
          <Field label="Description (বাংলা)"><textarea rows={4} className="input" value={f.description_bn} onChange={set('description_bn')} /></Field>
          <Field label="URL slug (letters, numbers, hyphens)"><input required className="input" value={f.slug} onChange={(e) => { setSlugTouched(true); setF({ ...f, slug: e.target.value }) }} /></Field>
          <Field label="Category (pick one, or type a new name to create it)"><input required list="cat-list" className="input" value={f.category_name} onChange={set('category_name')} /><datalist id="cat-list">{cats.map((c) => <option key={c.id} value={c.name_en} />)}</datalist></Field>
          <Field label="Price (৳)"><input required type="number" min="0" step="1" className="input" value={f.price} onChange={set('price')} /></Field>
          <Field label="Sale price (৳, optional)"><input type="number" min="0" step="1" className="input" value={f.sale_price} onChange={set('sale_price')} /></Field>
          <Field label="Status"><select className="input" value={f.status} onChange={set('status')}><option value="draft">Draft (hidden)</option><option value="published">Published</option><option value="archived">Archived</option></select></Field>
          <div className="flex items-end gap-6 pb-2">
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_featured} onChange={set('is_featured')} /> Featured</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_new} onChange={set('is_new')} /> New arrival</label>
          </div>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Sizes, colors &amp; stock</h2>
            <button type="button" className="btn-outline" onClick={() => setF({ ...f, variants: [...f.variants, { size: '', color: '', stock: 0 }] })}>Add variant</button></div>
          <div className="mb-4 grid gap-2 border border-line bg-clay p-3 sm:grid-cols-[2fr_1fr_100px_auto]">
            <input aria-label="Sizes, comma separated" placeholder="Sizes: M, L, XL, XXL" className="input" value={quick.sizes} onChange={(e) => setQuick({ ...quick, sizes: e.target.value })} />
            <input aria-label="Color" placeholder="Color: Black" className="input" value={quick.color} onChange={(e) => setQuick({ ...quick, color: e.target.value })} />
            <input aria-label="Stock for each size" type="number" min="0" placeholder="Stock" className="input" value={quick.stock} onChange={(e) => setQuick({ ...quick, stock: e.target.value })} />
            <button type="button" className="btn-outline" onClick={makeRows}>Create rows</button>
          </div>
          <div className="space-y-2">
            {f.variants.map((v, i) => (
              <div key={v.id || i} className="grid grid-cols-[1fr_1fr_90px_auto] items-center gap-2">
                <input aria-label="Size" required placeholder="Size (M)" className="input" value={v.size} onChange={(e) => setVariant(i, 'size', e.target.value)} />
                <input aria-label="Color" required placeholder="Color (Black)" className="input" value={v.color} onChange={(e) => setVariant(i, 'color', e.target.value)} />
                <input aria-label="Stock" type="number" min="0" className="input" value={v.stock} onChange={(e) => setVariant(i, 'stock', e.target.value)} />
                <button type="button" aria-label="Remove variant" className="p-2 text-danger" onClick={() => setF({ ...f, variants: f.variants.filter((_, j) => j !== i) })}><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Use English color names like Black, White, Beige, Grey so the store can translate them.</p>
        </Card>

        <Card>
          <h2 className="mb-3 font-bold">Images (JPG, PNG, WebP up to 5 MB). The first image is the main photo.</h2>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={onFiles} />
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {f.images.map((url, i) => (
              <li key={url} className="rounded border border-line p-2">
                <img src={url} alt="" className="aspect-[4/5] w-full rounded object-cover" />
                <div className="mt-2 flex justify-between">
                  <button type="button" aria-label="Move earlier" onClick={() => moveImg(i, -1)}><ArrowUp size={16} /></button>
                  <button type="button" aria-label="Move later" onClick={() => moveImg(i, 1)}><ArrowDown size={16} /></button>
                  <button type="button" aria-label="Remove image" className="text-danger" onClick={() => setF({ ...f, images: f.images.filter((_, j) => j !== i) })}><Trash2 size={16} /></button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <button type="submit" disabled={busy} className="btn-primary">{busy ? 'Saving...' : 'Save product'}</button>
      </form>
    </>
  )
}
