import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import rateLimit from 'express-rate-limit'
import { env } from './config/env.js'
import { pool } from './config/db.js'
import { errorHandler, notFound } from './middleware/error.js'
import authRoutes from './routes/auth.js'
import catalogRoutes from './routes/catalog.js'
import orderRoutes from './routes/orders.js'
import paymentRoutes from './routes/payments.js'
import adminRoutes, { UPLOAD_DIR } from './routes/admin.js'

const app = express()
if (env.isProd) app.set('trust proxy', 1) // needed behind nginx / hosting proxies for correct rate limiting

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(cors({ origin: env.clientOrigin, credentials: true }))
app.use(express.json({ limit: '200kb' }))
app.use(cookieParser())
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: true, legacyHeaders: false }))

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', index: false }))

app.get('/api/health', async (_req, res) => {
  await pool.query('SELECT 1')
  res.json({ ok: true })
})

app.use('/api/auth', authRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api', catalogRoutes)

app.use(notFound)
app.use(errorHandler)

app.listen(env.port, () => console.log(`RAFWEAR API running on http://localhost:${env.port}`))
