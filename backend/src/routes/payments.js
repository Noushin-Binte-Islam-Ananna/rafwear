import { Router } from 'express'
import * as payment from '../services/payment.js'

const router = Router()

// Tells the frontend whether to offer online payment.
router.get('/config', (_req, res) => res.json({ online: payment.isConfigured() }))

// TODO (when you have a merchant account): POST /init, POST /ipn (server-to-server notification),
// GET /success|/fail|/cancel (browser redirects - these must NEVER mark an order as paid).

export default router
