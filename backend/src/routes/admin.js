import { Router } from 'express'
import multer from 'multer'
import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import { pool, withTransaction } from '../config/db.js'
import { requireAdmin } from '../middleware/auth.js'
import { HttpError } from '../utils/errors.js'
import { attachMedia, PRODUCT_SELECT } from '../utils/products.js'
import { SETTING_KEYS } from '../utils/settingsKeys.js'
import { env } from '../config/env.js'

const router = Router()
router.use(requireAdmin) // every admin route below is protected on the server

export const UPLOAD_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads')

/* ---------- Dashboard stats (real data only; cancelled orders never count as revenue) ---------- */
router.get('/stats', async (_req, res) => {
  const [[p]] = await pool.query("SELECT COUNT(*) AS n FROM products WHERE status <> 'archived'")
  const [[o]] = await pool.query('SELECT COUNT(*) AS n, SUM(order_status = \'pending\') AS pending FROM orders')
  const [[s]] = await pool.query(
    `SELECT COALESCE(SUM(total),0) AS booked, COUNT(*) AS n,
            COALESCE(SUM(CASE WHEN payment_status='paid' THEN total END),0) AS paid
     FROM orders WHERE order_status <> 'cancelled'`)
  const [recent] = await pool.query('SELECT id, order_number, customer_name, total, order_status, payment_status, created_at FROM orders ORDER BY created_at DESC LIMIT 5')
  const [days] = await pool.query(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, COALESCE(SUM(total),0) AS revenue FROM orders
     WHERE order_status <> 'cancelled' AND created_at >= (CURDATE() - INTERVAL 6 DAY) GROUP BY d`)
  const [byStatus] = await pool.query('SELECT order_status AS status, COUNT(*) AS n FROM orders GROUP BY order_status')
  const [top] = await pool.query(
    `SELECT i.product_name_en AS name_en, i.product_name_bn AS name_bn, SUM(i.quantity) AS units
     FROM order_items i JOIN orders o ON o.id = i.order_id WHERE o.order_status <> 'cancelled'
     GROUP BY i.product_id, i.product_name_en, i.product_name_bn ORDER BY units DESC LIMIT 5`)
  const [low] = await pool.query(
    `SELECT p.id, p.name_en, v.size, v.color, v.stock FROM product_variants v JOIN products p ON p.id = v.product_id
     WHERE v.stock < 10 AND p.status <> 'archived' ORDER BY v.stock ASC, p.id LIMIT 50`)
  const [[{ today }]] = await pool.query("SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today")
  res.json({
    today, totalProducts: p.n, totalOrders: o.n, pendingOrders: Number(o.pending) || 0,
    revenue: s.booked, paidSales: s.paid, bookedSales: s.booked,
    averageOrderValue: s.n ? Math.round((s.booked / s.n) * 100) / 100 : 0,
    last7Days: days, statusBreakdown: byStatus, topProducts: top, lowStock: low, recentOrders: recent,
  })
})

/* ---------- Products ---------- */
const productSchema = z.object({
  category_id: z.number().int().positive().optional(),
  category_name: z.string().trim().max(100).optional(),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,150}$/, 'INVALID_SLUG'),
  name_bn: z.string().trim().min(1).max(200),
  name_en: z.string().trim().min(1).max(200),
  description_bn: z.string().max(5000).optional().default(''),
  description_en: z.string().max(5000).optional().default(''),
  price: z.number().min(0).max(10000000),
  sale_price: z.number().min(0).nullable().optional(),
  is_featured: z.boolean().default(false),
  is_new: z.boolean().default(false),
  status: z.enum(['draft', 'published', 'archived']),
  variants: z.array(z.object({
    id: z.number().int().positive().optional(),
    size: z.string().trim().min(1).max(20),
    color: z.string().trim().min(1).max(40),
    stock: z.number().int().min(0).max(100000),
  })).max(100),
  images: z.array(z.string().max(255)).max(12),
}).refine((d) => d.sale_price == null || d.sale_price < d.price, { path: ['sale_price'], message: 'SALE_TOO_HIGH' })
  .refine((d) => d.category_id || d.category_name, { path: ['category_name'], message: 'REQUIRED' })

router.get('/products', async (_req, res) => {
  const [rows] = await pool.query(`${PRODUCT_SELECT} ORDER BY p.created_at DESC LIMIT 500`)
  res.json({ products: await attachMedia(rows) })
})

router.get('/products/:id', async (req, res) => {
  const [rows] = await pool.query(`${PRODUCT_SELECT} WHERE p.id = ?`, [req.params.id])
  if (!rows[0]) throw new HttpError(404, 'PRODUCT_NOT_FOUND', 'Product not found')
  res.json({ product: (await attachMedia(rows))[0] })
})

const slugify = (x) => x.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// "Type to create new": reuse a category with this name, or create it
async function resolveCategory(conn, d) {
  if (d.category_id) return d.category_id
  const name = d.category_name.trim()
  const [found] = await conn.query('SELECT id FROM categories WHERE LOWER(name_en) = LOWER(?) OR LOWER(name_bn) = LOWER(?)', [name, name])
  if (found[0]) return found[0].id
  const base = slugify(name) || `category-${Date.now().toString(36)}`
  let slug = base
  for (let n = 2; ; n++) {
    const [dup] = await conn.query('SELECT id FROM categories WHERE slug = ?', [slug])
    if (!dup[0]) break
    slug = `${base}-${n}`
  }
  const [[{ next }]] = await conn.query('SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM categories')
  const [r] = await conn.query('INSERT INTO categories (slug, name_bn, name_en, sort_order) VALUES (?, ?, ?, ?)', [slug, name, name, next])
  return r.insertId
}

async function saveProduct(conn, id, d) {
  const categoryId = await resolveCategory(conn, d)
  const cols = [categoryId, d.slug, d.name_bn, d.name_en, d.description_bn, d.description_en, d.price,
    d.sale_price ?? null, d.is_featured ? 1 : 0, d.is_new ? 1 : 0, d.status]
  if (id) {
    await conn.query(
      `UPDATE products SET category_id=?, slug=?, name_bn=?, name_en=?, description_bn=?, description_en=?, price=?,
       sale_price=?, is_featured=?, is_new=?, status=? WHERE id=?`, [...cols, id])
  } else {
    const [r] = await conn.query(
      `INSERT INTO products (category_id, slug, name_bn, name_en, description_bn, description_en, price, sale_price, is_featured, is_new, status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`, cols)
    id = r.insertId
  }
  // Variants: update the ones we know, insert new ones, remove the ones that were deleted in the form.
  const keep = d.variants.filter((v) => v.id).map((v) => v.id)
  if (keep.length) await conn.query('DELETE FROM product_variants WHERE product_id = ? AND id NOT IN (?)', [id, keep])
  else await conn.query('DELETE FROM product_variants WHERE product_id = ?', [id])
  for (const v of d.variants) {
    if (v.id) await conn.query('UPDATE product_variants SET size=?, color=?, stock=? WHERE id=? AND product_id=?', [v.size, v.color, v.stock, v.id, id])
    else await conn.query('INSERT INTO product_variants (product_id, size, color, stock) VALUES (?,?,?,?)', [id, v.size, v.color, v.stock])
  }
  await conn.query('DELETE FROM product_images WHERE product_id = ?', [id])
  for (let i = 0; i < d.images.length; i++) {
    await conn.query('INSERT INTO product_images (product_id, url, sort_order) VALUES (?,?,?)', [id, d.images[i], i])
  }
  return id
}

router.post('/products', async (req, res) => {
  const d = productSchema.parse(req.body)
  const id = await withTransaction((conn) => saveProduct(conn, null, d))
  res.status(201).json({ id })
})

router.put('/products/:id', async (req, res) => {
  const d = productSchema.parse(req.body)
  await withTransaction((conn) => saveProduct(conn, Number(req.params.id), d))
  res.json({ id: Number(req.params.id) })
})

// "Delete" = archive, so old orders keep their product link.
router.delete('/products/:id', async (req, res) => {
  await pool.query("UPDATE products SET status = 'archived' WHERE id = ?", [req.params.id])
  res.json({ ok: true })
})

// Inline edits from the product list: visibility toggle, and stock for single-variant products
router.patch('/products/:id/quick', async (req, res) => {
  const d = z.object({ status: z.enum(['draft', 'published']).optional(), stock: z.number().int().min(0).max(100000).optional() }).parse(req.body)
  if (d.status) await pool.query('UPDATE products SET status = ? WHERE id = ?', [d.status, req.params.id])
  if (d.stock !== undefined) {
    const [v] = await pool.query('SELECT id FROM product_variants WHERE product_id = ?', [req.params.id])
    if (v.length !== 1) throw new HttpError(400, 'MULTIPLE_VARIANTS', 'Edit stock per size in the product form')
    await pool.query('UPDATE product_variants SET stock = ? WHERE id = ?', [d.stock, v[0].id])
  }
  res.json({ ok: true })
})

/* ---------- Categories ---------- */
router.put('/categories/:id', async (req, res) => {
  const d = z.object({
    name_bn: z.string().trim().min(1).max(100), name_en: z.string().trim().min(1).max(100),
    description_bn: z.string().max(1000).optional().default(''), description_en: z.string().max(1000).optional().default(''),
  }).parse(req.body)
  await pool.query('UPDATE categories SET name_bn=?, name_en=?, description_bn=?, description_en=? WHERE id=?',
    [d.name_bn, d.name_en, d.description_bn, d.description_en, req.params.id])
  res.json({ ok: true })
})

/* ---------- Orders ---------- */
router.get('/orders', async (req, res) => {
  const status = z.enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']).optional().parse(req.query.status || undefined)
  const [rows] = await pool.query(
    `SELECT o.id, o.order_number, o.customer_name, o.phone, o.address, o.district, o.total, o.payment_method, o.payment_status, o.order_status, o.created_at,
            (SELECT GROUP_CONCAT(CONCAT(i.product_name_en, ' (', i.size, '/', i.color, ') x', i.quantity) SEPARATOR ', ') FROM order_items i WHERE i.order_id = o.id) AS items_text
     FROM orders o ${status ? 'WHERE o.order_status = ?' : ''} ORDER BY o.created_at DESC LIMIT 200`,
    status ? [status] : []
  )
  res.json({ orders: rows })
})

router.get('/orders/:id', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [req.params.id])
  if (!rows[0]) throw new HttpError(404, 'ORDER_NOT_FOUND', 'Order not found')
  const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [req.params.id])
  res.json({ order: { ...rows[0], items } })
})

router.patch('/orders/:id', async (req, res) => {
  const d = z.object({
    order_status: z.enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']).optional(),
    payment_status: z.enum(['unpaid', 'pending', 'paid', 'failed', 'cancelled', 'refunded']).optional(),
    courier_name: z.string().trim().max(100).nullable().optional(),
    tracking_code: z.string().trim().max(100).nullable().optional(),
  }).parse(req.body)

  await withTransaction(async (conn) => {
    const [rows] = await conn.query('SELECT * FROM orders WHERE id = ? FOR UPDATE', [req.params.id])
    const o = rows[0]
    if (!o) throw new HttpError(404, 'ORDER_NOT_FOUND', 'Order not found')
    if (o.order_status === 'cancelled' && d.order_status && d.order_status !== 'cancelled') {
      throw new HttpError(400, 'ORDER_ALREADY_CANCELLED', 'A cancelled order cannot be reopened')
    }
    // Cancelling puts the reserved stock back.
    if (d.order_status === 'cancelled' && o.order_status !== 'cancelled') {
      await conn.query(
        `UPDATE product_variants v JOIN order_items i ON i.variant_id = v.id
         SET v.stock = v.stock + i.quantity WHERE i.order_id = ?`, [o.id])
    }
    const sets = []; const vals = []
    for (const k of ['order_status', 'payment_status', 'courier_name', 'tracking_code']) {
      if (d[k] !== undefined) { sets.push(`${k} = ?`); vals.push(d[k]) }
    }
    if (sets.length) await conn.query(`UPDATE orders SET ${sets.join(', ')} WHERE id = ?`, [...vals, o.id])
  })
  res.json({ ok: true })
})

/* ---------- Customers (derived from orders) ---------- */
router.get('/customers', async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT phone, SUBSTRING_INDEX(GROUP_CONCAT(customer_name ORDER BY created_at DESC SEPARATOR '\n'), '\n', 1) AS name,
            COUNT(*) AS orders, COALESCE(SUM(CASE WHEN order_status <> 'cancelled' THEN total END), 0) AS spent
     FROM orders GROUP BY phone ORDER BY spent DESC LIMIT 500`)
  res.json({ customers: rows })
})

/* ---------- Coupons (not applied at checkout yet) ---------- */
router.get('/coupons', async (_req, res) => {
  const [rows] = await pool.query('SELECT id, code, percent, active, created_at FROM coupons ORDER BY id DESC')
  res.json({ coupons: rows.map((c) => ({ ...c, active: !!c.active })) })
})
router.post('/coupons', async (req, res) => {
  const d = z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,40}$/, 'INVALID_CODE'), percent: z.number().int().min(1).max(100) }).parse(req.body)
  await pool.query('INSERT INTO coupons (code, percent) VALUES (?, ?)', [d.code, d.percent])
  res.status(201).json({ ok: true })
})
router.patch('/coupons/:id', async (req, res) => {
  const d = z.object({ active: z.boolean() }).parse(req.body)
  await pool.query('UPDATE coupons SET active = ? WHERE id = ?', [d.active ? 1 : 0, req.params.id])
  res.json({ ok: true })
})
router.delete('/coupons/:id', async (req, res) => {
  await pool.query('DELETE FROM coupons WHERE id = ?', [req.params.id])
  res.json({ ok: true })
})

/* ---------- Payment gateway keys: write-only, encrypted, never sent to a browser ---------- */
const secretKey = () => crypto.createHash('sha256').update(env.jwtSecret).digest()
function encrypt(text) {
  const iv = crypto.randomBytes(12)
  const c = crypto.createCipheriv('aes-256-gcm', secretKey(), iv)
  const enc = Buffer.concat([c.update(text, 'utf8'), c.final()])
  return [iv, c.getAuthTag(), enc].map((b) => b.toString('base64')).join(':')
}
router.get('/payment-settings', async (_req, res) => {
  const [rows] = await pool.query("SELECT setting_key, setting_value FROM private_settings WHERE setting_key IN ('sslcommerz_store_id','sslcommerz_store_password')")
  const m = Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]))
  // The password is NEVER returned, only whether one is saved.
  res.json({ storeId: m.sslcommerz_store_id || '', passwordSet: !!m.sslcommerz_store_password })
})
router.put('/payment-settings', async (req, res) => {
  const d = z.object({ storeId: z.string().trim().max(100).optional(), storePassword: z.string().max(200).optional() }).parse(req.body)
  const put = (k, v) => pool.query('INSERT INTO private_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)', [k, v])
  if (d.storeId !== undefined) await put('sslcommerz_store_id', d.storeId)
  if (d.storePassword) await put('sslcommerz_store_password', encrypt(d.storePassword)) // empty = leave unchanged
  res.json({ ok: true })
})

/* ---------- Settings ---------- */
router.put('/settings', async (req, res) => {
  const body = z.record(z.string(), z.string().max(8000)).parse(req.body)
  const entries = Object.entries(body).filter(([k]) => SETTING_KEYS.includes(k))
  for (const [k, v] of entries) {
    await pool.query(
      'INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)',
      [k, v]
    )
  }
  res.json({ saved: entries.length })
})

/* ---------- Image uploads ---------- */
// Files are checked by their real bytes ("magic numbers"), not just the filename or the browser's MIME type.
function detectType(buf) {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg'
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png'
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp'
  return null
}

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } })

router.post('/upload', upload.single('image'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'NO_FILE', 'No file')
  const type = detectType(req.file.buffer)
  if (!type) throw new HttpError(400, 'INVALID_IMAGE', 'Only JPG, PNG or WebP images are allowed')
  const name = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}.${type}` // safe, server-generated name
  await fs.mkdir(UPLOAD_DIR, { recursive: true })
  await fs.writeFile(path.join(UPLOAD_DIR, name), req.file.buffer)
  res.status(201).json({ url: `/uploads/${name}` })
})

router.get('/uploads', async (_req, res) => {
  await fs.mkdir(UPLOAD_DIR, { recursive: true })
  const files = (await fs.readdir(UPLOAD_DIR)).filter((f) => /^[\w-]+\.(jpg|png|webp)$/.test(f)).sort().reverse()
  res.json({ files: files.map((f) => `/uploads/${f}`) })
})

router.delete('/uploads/:name', async (req, res) => {
  if (!/^[\w-]+\.(jpg|png|webp)$/.test(req.params.name)) throw new HttpError(400, 'INVALID_NAME', 'Invalid file name')
  await fs.rm(path.join(UPLOAD_DIR, req.params.name), { force: true })
  res.json({ ok: true })
})

export default router
