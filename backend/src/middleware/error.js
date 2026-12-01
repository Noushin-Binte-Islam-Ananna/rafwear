import { ZodError } from 'zod'
import { HttpError } from '../utils/errors.js'
import { env } from '../config/env.js'

export function notFound(_req, res) {
  res.status(404).json({ code: 'NOT_FOUND', message: 'Not found' })
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    const fields = {}
    for (const issue of err.issues) fields[issue.path.join('.')] = issue.message
    return res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Invalid input', fields })
  }
  if (err instanceof HttpError) {
    return res.status(err.status).json({ code: err.code, message: err.message, ...err.extra })
  }
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ code: 'DUPLICATE', message: 'Already exists' })
  }
  if (err.name === 'MulterError') {
    return res.status(400).json({ code: 'UPLOAD_ERROR', message: err.message })
  }
  console.error(err)
  // Never leak internals to customers
  res.status(500).json({ code: 'SERVER_ERROR', message: env.isProd ? 'Something went wrong' : err.message })
}
