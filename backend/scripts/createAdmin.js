// Usage: fill ADMIN_* in backend/.env, then run:  npm run create-admin
import bcrypt from 'bcrypt'
import { env } from '../src/config/env.js'
import { pool } from '../src/config/db.js'
import { BD_PHONE, normalizePhone } from '../src/utils/pricing.js'

const name = process.env.ADMIN_NAME
const phone = normalizePhone(process.env.ADMIN_PHONE)
const email = process.env.ADMIN_EMAIL || null
const password = process.env.ADMIN_PASSWORD

if (!name || !BD_PHONE.test(phone) || !password || password.length < 10) {
  console.error('Set ADMIN_NAME, ADMIN_PHONE (01XXXXXXXXX) and ADMIN_PASSWORD (10+ characters) in backend/.env')
  process.exit(1)
}

const hash = await bcrypt.hash(password, 12)
await pool.query(
  `INSERT INTO users (name, phone, email, password_hash, role) VALUES (?, ?, ?, ?, 'admin')
   ON DUPLICATE KEY UPDATE role = 'admin', password_hash = VALUES(password_hash), name = VALUES(name)`,
  [name, phone, email, hash]
)
console.log(`Admin ready. Log in at /admin/login with phone ${phone}. Now delete ADMIN_PASSWORD from .env.`)
await pool.end()
void env
