import api, { isServerDown } from './api.js'
import { demoCategories, demoProducts, filterDemo } from './demoData.js'

// Every read falls back to demo data if the backend is not running, so you can preview the design.
export async function getProducts(params) {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null))
  try {
    const { data } = await api.get('/products', { params: clean })
    return { ...data, demo: false }
  } catch (e) {
    if (!isServerDown(e)) throw e
    return { ...filterDemo(clean), demo: true }
  }
}

export async function getProduct(slug) {
  try {
    const { data } = await api.get(`/products/${encodeURIComponent(slug)}`)
    return { product: data.product, demo: false }
  } catch (e) {
    if (e.response?.status === 404) return { product: null, demo: false }
    if (!isServerDown(e)) throw e
    return { product: demoProducts.find((p) => p.slug === slug) || null, demo: true }
  }
}

export async function getCategories() {
  try {
    const { data } = await api.get('/categories')
    return data.categories
  } catch (e) {
    if (!isServerDown(e)) throw e
    return demoCategories
  }
}

export async function validateCart(items) {
  const { data } = await api.post('/cart/validate', { items })
  return data.items
}

export async function getPaymentConfig() {
  try {
    const { data } = await api.get('/payments/config')
    return data
  } catch {
    return { online: false }
  }
}
