import { env } from '../config/env.js'

// Online payment adapter. It is intentionally NOT implemented yet.
// Cash on Delivery works without it. See README "Online payment" for the steps to finish it.
export function isConfigured() {
  // Even with credentials in .env, init/verify below must be written and sandbox-tested first.
  return false && Boolean(env.sslcommerz.storeId && env.sslcommerz.storePassword)
}

export async function initSession() {
  throw new Error('Online payment is not implemented yet')
}

export async function verifyPayment() {
  throw new Error('Online payment is not implemented yet')
}
