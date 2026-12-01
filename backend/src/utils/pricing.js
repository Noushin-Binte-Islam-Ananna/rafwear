// Pure business-logic helpers (unit tested in pricing.test.js)
export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100

export const effectivePrice = (price, salePrice) =>
  salePrice !== null && salePrice !== undefined && Number(salePrice) < Number(price)
    ? Number(salePrice)
    : Number(price)

export function isDhaka(district) {
  const d = String(district || '').trim().toLowerCase()
  return d === 'dhaka' || d === 'ঢাকা'
}

// settings: { delivery_fee_dhaka, delivery_fee_outside, free_delivery_over } (strings or numbers)
export function deliveryFee(subtotal, district, settings) {
  const freeOver = Number(settings.free_delivery_over) || 0
  if (freeOver > 0 && subtotal >= freeOver) return 0
  const fee = isDhaka(district) ? settings.delivery_fee_dhaka : settings.delivery_fee_outside
  return round2(Number(fee) || 0)
}

export function normalizePhone(input) {
  const digits = String(input || '').replace(/[\s-]/g, '')
  return digits.replace(/^\+?88/, '')
}
export const BD_PHONE = /^01[3-9]\d{8}$/
