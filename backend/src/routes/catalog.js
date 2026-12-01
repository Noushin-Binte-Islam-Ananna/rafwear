import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../config/db.js'
import { HttpError } from '../utils/errors.js'
import { attachMedia, getSettings, PRODUCT_SELECT } from '../utils/products.js'
import { effectivePrice } from '../utils/pricing.js'

const router = Router()

router.get('/categories', async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM categories ORDER BY sort_order, id')
  res.json({ categories: rows })
})

router.get('/settings', async (_req, res) => {
  res.json({ settings: await getSettings() })
})

const listSchema = z.object({
  category: z.string().max(60).optional(),
  q: z.string().trim().max(100).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  size: z.string().max(20).optional(),
  color: z.string().max(40).optional(),
  featured: z.enum(['1']).optional(),
  isNew: z.enum(['1']).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
})

const SORTS = {
  newest: 'p.created_at DESC, p.id DESC',
  price_asc: 'COALESCE(p.sale_price, p.price) ASC, p.id DESC',
  price_desc: 'COALESCE(p.sale_price, p.price) DESC, p.id DESC',
}

router.get('/products', async (req, res) => {
  const f = listSchema.parse(req.query)
  const where = ["p.status = 'published'"]
  const params = []

  if (f.category) { where.push('c.slug = ?'); params.push(f.category) }
  if (f.q) {
    const like = `%${f.q.replace(/[%_\\]/g, '\\$&')}%`
    where.push('(p.name_en LIKE ? OR p.name_bn LIKE ?)')
    params.push(like, like)
  }
  if (f.minPrice !== undefined) { where.push('COALESCE(p.sale_price, p.price) >= ?'); params.push(f.minPrice) }
  if (f.maxPrice !== undefined) { where.push('COALESCE(p.sale_price, p.price) <= ?'); params.push(f.maxPrice) }
  if (f.size) {
    where.push('EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.size = ? AND v.stock > 0)')
    params.push(f.size)
  }
  if (f.color) {
    where.push('EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.color = ? AND v.stock > 0)')
    params.push(f.color)
  }
  if (f.featured) where.push('p.is_featured = 1')
  if (f.isNew) where.push('p.is_new = 1')

  const whereSql = `WHERE ${where.join(' AND ')}`
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM products p JOIN categories c ON c.id = p.category_id ${whereSql}`,
    params
  )
  const [rows] = await pool.query(
    `${PRODUCT_SELECT} ${whereSql} ORDER BY ${SORTS[f.sort]} LIMIT ? OFFSET ?`,
    [...params, f.limit, (f.page - 1) * f.limit]
  )
  res.json({ products: await attachMedia(rows), total, page: f.page, limit: f.limit })
})

router.get('/products/:slug', async (req, res) => {
  const [rows] = await pool.query(`${PRODUCT_SELECT} WHERE p.slug = ? AND p.status = 'published'`, [req.params.slug])
  if (!rows[0]) throw new HttpError(404, 'PRODUCT_NOT_FOUND', 'Product not found')
  const [product] = await attachMedia(rows)
  res.json({ product })
})

// Cart check: the browser sends variant ids + quantities, the server answers with CURRENT prices and stock.
router.post('/cart/validate', async (req, res) => {
  const { items } = z
    .object({ items: z.array(z.object({ variantId: z.coerce.number().int().positive(), quantity: z.number().int().min(1).max(10) })).max(30) })
    .parse(req.body)
  if (!items.length) return res.json({ items: [] })
  const [rows] = await pool.query(
    `SELECT v.id, v.stock, p.price, p.sale_price, p.status
     FROM product_variants v JOIN products p ON p.id = v.product_id WHERE v.id IN (?)`,
    [items.map((i) => i.variantId)]
  )
  const byId = new Map(rows.map((r) => [r.id, r]))
  res.json({
    items: items.map((i) => {
      const r = byId.get(i.variantId)
      const available = !!r && r.status === 'published' && r.stock > 0
      return {
        variantId: i.variantId,
        available,
        stock: r ? r.stock : 0,
        price: r ? effectivePrice(r.price, r.sale_price) : null,
      }
    }),
  })
})

export default router
