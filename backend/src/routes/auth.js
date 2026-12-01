import { Router } from 'express'
import bcrypt from 'bcrypt'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { pool } from '../config/db.js'
import { COOKIE, cookieOptions, requireAuth, signToken } from '../middleware/auth.js'
import { HttpError } from '../utils/errors.js'
import { BD_PHONE, normalizePhone } from '../utils/pricing.js'

const router = Router()

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 'TOO_MANY_REQUESTS', message: 'Too many attempts' },
})

const phone = z.string().transform(normalizePhone).refine((v) => BD_PHONE.test(v), 'INVALID_PHONE')
const optionalEmail = z.union([z.literal(''), z.string().email('INVALID_EMAIL')]).optional()

const registerSchema = z.object({
  name: z.string().trim().min(2, 'REQUIRED').max(100),
  phone,
  email: optionalEmail,
  password: z.string().min(8, 'PASSWORD_SHORT').max(72),
})

const publicUser = (u) => ({ id: u.id, name: u.name, phone: u.phone, email: u.email, role: u.role })

router.post('/register', authLimiter, async (req, res) => {
  const data = registerSchema.parse(req.body)
  const hash = await bcrypt.hash(data.password, 12)
  // role is ALWAYS 'customer' here. Admins are created only with the create-admin script.
  const [result] = await pool.query(
    "INSERT INTO users (name, phone, email, password_hash, role) VALUES (?, ?, ?, ?, 'customer')",
    [data.name, data.phone, data.email || null, hash]
  ).catch((e) => {
    if (e.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'ACCOUNT_EXISTS', 'Account already exists')
    throw e
  })
  const user = { id: result.insertId, name: data.name, phone: data.phone, email: data.email || null, role: 'customer' }
  res.cookie(COOKIE, signToken(user), cookieOptions)
  res.status(201).json({ user: publicUser(user) })
})

router.post('/login', authLimiter, async (req, res) => {
  const { identifier, password } = z
    .object({ identifier: z.string().trim().min(3), password: z.string().min(1).max(72) })
    .parse(req.body)
  const isEmail = identifier.includes('@')
  const [rows] = await pool.query(
    `SELECT * FROM users WHERE ${isEmail ? 'email' : 'phone'} = ?`,
    [isEmail ? identifier : normalizePhone(identifier)]
  )
  const user = rows[0]
  // Same error for "no such user" and "wrong password" so attackers can't probe accounts
  const ok = user && (await bcrypt.compare(password, user.password_hash))
  if (!ok) throw new HttpError(401, 'INVALID_CREDENTIALS', 'Invalid credentials')
  res.cookie(COOKIE, signToken(user), cookieOptions)
  res.json({ user: publicUser(user) })
})

router.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE, { ...cookieOptions, maxAge: undefined })
  res.json({ ok: true })
})

router.get('/me', requireAuth, async (req, res) => {
  const [rows] = await pool.query('SELECT id, name, phone, email, role FROM users WHERE id = ?', [req.user.id])
  res.json({ user: publicUser(rows[0]) })
})

router.put('/me', requireAuth, async (req, res) => {
  const data = z.object({ name: z.string().trim().min(2).max(100), email: optionalEmail }).parse(req.body)
  await pool.query('UPDATE users SET name = ?, email = ? WHERE id = ?', [data.name, data.email || null, req.user.id])
  const [rows] = await pool.query('SELECT id, name, phone, email, role FROM users WHERE id = ?', [req.user.id])
  res.json({ user: publicUser(rows[0]) })
})

router.post('/change-password', authLimiter, requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = z.object({ currentPassword: z.string().min(1).max(72), newPassword: z.string().min(8, 'PASSWORD_SHORT').max(72) }).parse(req.body)
  if (req.user.role === 'admin' && newPassword.length < 10) throw new HttpError(400, 'ADMIN_PASSWORD_SHORT', 'Admin password needs 10+ characters')
  const [rows] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id])
  if (!(await bcrypt.compare(currentPassword, rows[0].password_hash))) throw new HttpError(400, 'WRONG_PASSWORD', 'Current password is wrong')
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(newPassword, 12), req.user.id])
  res.json({ ok: true })
})

export default router
