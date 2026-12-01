import { useEffect } from 'react'
import { ASSETS } from '../config/assets.js'

export const COLOR_HEX = { Black: '#111111', White: '#ffffff', Beige: '#d8c9b0', Grey: '#a3a3a0', Navy: '#1f2a44', Olive: '#6b6b3a' }

export const effectivePrice = (p) => (p.salePrice != null && p.salePrice < p.price ? p.salePrice : p.price)
export const isOnSale = (p) => p.salePrice != null && p.salePrice < p.price

export function productImage(p) {
  return p.images?.[0] || ASSETS.productPlaceholder(p.categorySlug) || ASSETS.genericPlaceholder
}

// Sets the browser tab title
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | RAFWEAR` : 'RAFWEAR – WEAR YOUR IDENTITY.'
  }, [title])
}

export const PHONE_RE = /^(?:\+?88)?01[3-9]\d{8}$/
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
