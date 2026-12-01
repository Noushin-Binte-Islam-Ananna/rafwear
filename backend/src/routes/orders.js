import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { pool, withTransaction } from '../config/db.js'
import { optionalAuth, requireAuth } from '../middleware/auth.js'
import { HttpError } from '../utils/errors.js'
import { BD_PHONE, deliveryFee, effectivePrice, normalizePhone, round2 } from '../utils/pricing.js'
import { getSettings } from '../utils/products.js'
import * as payment from '../services/payment.js'

const router = Router()

const orderLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 'TOO_MANY_REQUESTS', message: 'Too many orders' },
})

const orderSchema = z.object({
  idempotencyKey: z.string().min(16).max(64),
  paymentMethod: z.enum(['cod', 'online']),
  items: z.array(z.object({ variantId: z.number().int().positive(), quantity: z.number().int().min(1).max(10) })).min(1).max(30),
  customer: z.object({
    name: z.string().trim().min(2).max(100),
    phone: z.string().transform(normalizePhone).refine((v) => BD_PHONE.test(v), 'INVALID_PHONE'),
    email: z.union([z.literal(''), z.string().email()]).optional(),
    address: z.string().trim().min(5).max(300),
    district: z.string().trim().min(2).max(60),
    notes: z.string().trim().max(500).optional(),
  }),
})

async function loadOrder(where, params) {
  const [orders] = await pool.query(`SELECT * FROM orders WHERE ${where}`, params)
  if (!orders[0]) return null
  const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ? ORDER BY id', [orders[0].id])
  return { ...orders[0], items }
}

const summary = (o) => ({ orderNumber: o.order_number, total: o.total, orderStatus: o.order_status, paymentStatus: o.payment_status })

// Public "Track order" box in the footer. Returns the STATUS ONLY (no name, phone or address).
const trackLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { code: 'TOO_MANY_REQUESTS', message: 'Too many attempts' } })
router.get('/track/:orderNumber', trackLimiter, async (req, res) => {
  const [rows] = await pool.query('SELECT order_status, payment_status FROM orders WHERE order_number = ?', [String(req.params.orderNumber).trim().toUpperCase()])
  if (!rows[0]) throw new HttpError(404, 'ORDER_NOT_FOUND', 'Order not found')
  res.json({ orderStatus: rows[0].order_status, paymentStatus: rows[0].payment_status })
})

// TODO(coupons): admin can already create coupons (table `coupons`). To apply one at checkout, accept an optional
// `couponCode` here, look it up (active = 1), and subtract percent% from the subtotal INSIDE the transaction below.
router.post('/', orderLimiter, optionalAuth, async (req, res) => {
  const data = orderSchema.parse(req.body)

  if (data.paymentMethod === 'online' && !payment.isConfigured()) {
    throw new HttpError(503, 'PAYMENT_NOT_CONFIGURED', 'Online payment is not available')
  }

  // Double-click / retry protection: same key => return the order we already created.
  const existing = await loadOrder('idempotency_key = ?', [data.idempotencyKey])
  if (existing) return res.status(200).json({ order: summary(existing) })

  // Merge duplicate lines and lock rows in a fixed order to avoid deadlocks.
  const merged = new Map()
  for (const i of data.items) merged.set(i.variantId, (merged.get(i.variantId) || 0) + i.quantity)
  const variantIds = [...merged.keys()].sort((a, b) => a - b)
  const settings = await getSettings()

  try {
    const order = await withTransaction(async (conn) => {
      // FOR UPDATE locks these stock rows until commit, so two buyers can't take the last item.
      const [rows] = await conn.query(
        `SELECT v.id, v.size, v.color, v.stock, p.id AS product_id, p.name_bn, p.name_en,
                p.price, p.sale_price, p.status
         FROM product_variants v JOIN products p ON p.id = v.product_id
         WHERE v.id IN (?) ORDER BY v.id FOR UPDATE`,
        [variantIds]
      )
      if (rows.length !== variantIds.length) throw new HttpError(409, 'ITEM_UNAVAILABLE', 'Item unavailable')

      let subtotal = 0
      const lines = rows.map((r) => {
        const qty = merged.get(r.id)
        if (r.status !== 'published') throw new HttpError(409, 'ITEM_UNAVAILABLE', 'Item unavailable')
        if (r.stock < qty) throw new HttpError(409, 'OUT_OF_STOCK', 'Not enough stock', { variantId: r.id, stock: r.stock })
        const unit = effectivePrice(r.price, r.sale_price) // price comes from the DB, never from the browser
        const lineTotal = round2(unit * qty)
        subtotal = round2(subtotal + lineTotal)
        return { r, qty, unit, lineTotal }
      })

      const fee = deliveryFee(subtotal, data.customer.district, settings)
      const total = round2(subtotal + fee)
      const orderNumber = `RW${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, '0')}`
      const c = data.customer

      const [ins] = await conn.query(
        `INSERT INTO orders (order_number, idempotency_key, user_id, customer_name, phone, email, address, district, notes,
                             payment_method, payment_status, order_status, subtotal, delivery_fee, total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unpaid', 'pending', ?, ?, ?)`,
        [orderNumber, data.idempotencyKey, req.user?.id || null, c.name, c.phone, c.email || null, c.address, c.district,
         c.notes || null, data.paymentMethod, subtotal, fee, total]
      )

      for (const l of lines) {
        await conn.query(
          `INSERT INTO order_items (order_id, product_id, variant_id, product_name_bn, product_name_en, size, color, unit_price, quantity, line_total)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [ins.insertId, l.r.product_id, l.r.id, l.r.name_bn, l.r.name_en, l.r.size, l.r.color, l.unit, l.qty, l.lineTotal]
        )
        await conn.query('UPDATE product_variants SET stock = stock - ? WHERE id = ?', [l.qty, l.r.id])
      }
      return { order_number: orderNumber, total, order_status: 'pending', payment_status: 'unpaid' }
    })
    res.status(201).json({ order: summary(order) })
  } catch (err) {
    // Two identical requests raced: the loser hits the UNIQUE key, so return the winner's order.
    if (err.code === 'ER_DUP_ENTRY') {
      const dup = await loadOrder('idempotency_key = ?', [data.idempotencyKey])
      if (dup) return res.status(200).json({ order: summary(dup) })
    }
    throw err
  }
})

router.get('/', requireAuth, async (req, res) => {
  const [orders] = await pool.query(
    'SELECT order_number, total, order_status, payment_status, payment_method, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 100',
    [req.user.id]
  )
  res.json({ orders })
})

// user_id is part of the query, so customers can never read someone else's order.
router.get('/:orderNumber', requireAuth, async (req, res) => {
  const order = await loadOrder('order_number = ? AND user_id = ?', [req.params.orderNumber, req.user.id])
  if (!order) throw new HttpError(404, 'ORDER_NOT_FOUND', 'Order not found')
  res.json({ order })
})

export default router
