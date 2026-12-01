import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { pool } from '../config/db.js'
import { HttpError } from '../utils/errors.js'

export const COOKIE = 'rw_token'

export const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.isProd,
  maxAge: 7 * 24 * 60 * 60 * 1000,
}

export function signToken(user) {
  return jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: '7d' })
}

function readUserId(req) {
  const token = req.cookies?.[COOKIE]
  if (!token) return null
  try {
    return jwt.verify(token, env.jwtSecret).sub
  } catch {
    return null
  }
}

// Attaches req.user if logged in, never fails.
export async function optionalAuth(req, _res, next) {
  const id = readUserId(req)
  if (id) {
    const [rows] = await pool.query('SELECT id, role FROM users WHERE id = ?', [id])
    req.user = rows[0] || null
  }
  next()
}

export async function requireAuth(req, _res, next) {
  const id = readUserId(req)
  if (!id) throw new HttpError(401, 'UNAUTHORIZED', 'Login required')
  const [rows] = await pool.query('SELECT id, role FROM users WHERE id = ?', [id])
  if (!rows[0]) throw new HttpError(401, 'UNAUTHORIZED', 'Login required')
  req.user = rows[0]
  next()
}

// Role is re-read from the database on every request, so removing admin rights is immediate.
export async function requireAdmin(req, res, next) {
  await requireAuth(req, res, () => {})
  if (req.user.role !== 'admin') throw new HttpError(403, 'FORBIDDEN', 'Admin only')
  next()
}
