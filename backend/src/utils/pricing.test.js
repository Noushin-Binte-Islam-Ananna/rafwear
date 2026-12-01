import test from 'node:test'
import assert from 'node:assert/strict'
import { deliveryFee, effectivePrice, normalizePhone, BD_PHONE, round2 } from './pricing.js'

const settings = { delivery_fee_dhaka: '60', delivery_fee_outside: '120', free_delivery_over: '0' }

test('sale price is used only when lower than price', () => {
  assert.equal(effectivePrice(1000, 800), 800)
  assert.equal(effectivePrice(1000, null), 1000)
  assert.equal(effectivePrice(1000, 1200), 1000)
})

test('delivery fee depends on district', () => {
  assert.equal(deliveryFee(1000, 'Dhaka', settings), 60)
  assert.equal(deliveryFee(1000, 'ঢাকা', settings), 60)
  assert.equal(deliveryFee(1000, 'Sylhet', settings), 120)
})

test('free delivery threshold', () => {
  const s = { ...settings, free_delivery_over: '2000' }
  assert.equal(deliveryFee(2000, 'Sylhet', s), 0)
  assert.equal(deliveryFee(1999, 'Sylhet', s), 120)
})

test('phone normalisation and validation', () => {
  assert.equal(normalizePhone('+8801712345678'), '01712345678')
  assert.equal(normalizePhone('017 1234-5678'), '01712345678')
  assert.ok(BD_PHONE.test('01712345678'))
  assert.ok(!BD_PHONE.test('01212345678'))
  assert.ok(!BD_PHONE.test('1712345678'))
})

test('round2 avoids float noise', () => {
  assert.equal(round2(0.1 + 0.2), 0.3)
})
