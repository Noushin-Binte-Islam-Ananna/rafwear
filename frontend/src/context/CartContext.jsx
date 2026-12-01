import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const CartContext = createContext(null)
const KEY = 'rafwear_cart'
const MAX_QTY = 10

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(raw) ? raw : []
  } catch { return [] }
}

// A cart line is a snapshot used for DISPLAY only. The server re-checks price and stock at checkout.
export function CartProvider({ children }) {
  const [items, setItems] = useState(load)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const openDrawer = useCallback(() => setDrawerOpen(true), [])
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(items)) } catch { /* ignore */ }
  }, [items])

  const add = useCallback((product, variant, quantity = 1) => {
    const price = product.salePrice != null && product.salePrice < product.price ? product.salePrice : product.price
    setItems((prev) => {
      const found = prev.find((i) => i.variantId === variant.id)
      const max = Math.min(MAX_QTY, variant.stock)
      if (found) return prev.map((i) => (i.variantId === variant.id ? { ...i, quantity: Math.min(max, i.quantity + quantity), stock: variant.stock, price } : i))
      return [...prev, {
        variantId: variant.id, productId: product.id, slug: product.slug, categorySlug: product.categorySlug,
        name_bn: product.name_bn, name_en: product.name_en, image: product.images?.[0] || null,
        price, size: variant.size, color: variant.color, quantity: Math.min(max, quantity), stock: variant.stock,
      }]
    })
  }, [])

  const setQuantity = useCallback((variantId, quantity) => {
    setItems((prev) => prev.map((i) => (i.variantId === variantId ? { ...i, quantity: Math.max(1, Math.min(MAX_QTY, i.stock, quantity)) } : i)))
  }, [])

  const remove = useCallback((variantId) => setItems((prev) => prev.filter((i) => i.variantId !== variantId)), [])
  const clear = useCallback(() => setItems([]), [])
  // Used after the server re-checks the cart: updates price/stock snapshots
  const sync = useCallback((updates) => {
    setItems((prev) => prev.map((i) => {
      const u = updates.find((x) => x.variantId === i.variantId)
      if (!u) return i
      if (!u.available) return { ...i, stock: 0, unavailable: true }
      return { ...i, price: u.price, stock: u.stock, unavailable: false, quantity: Math.min(i.quantity, u.stock) }
    }))
  }, [])

  const count = items.reduce((n, i) => n + i.quantity, 0)
  const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0)
  const value = useMemo(() => ({ items, count, subtotal, add, setQuantity, remove, clear, sync, MAX_QTY, drawerOpen, openDrawer, closeDrawer }), [items, count, subtotal, add, setQuantity, remove, clear, sync, drawerOpen, openDrawer, closeDrawer])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export const useCart = () => {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
