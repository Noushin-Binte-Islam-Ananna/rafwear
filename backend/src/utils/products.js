import { pool } from '../config/db.js'

// Turns DB rows into the JSON shape used by the frontend
export function mapProduct(row, images = [], variants = []) {
  return {
    id: row.id,
    slug: row.slug,
    categoryId: row.category_id,
    categorySlug: row.category_slug,
    category_name_bn: row.category_name_bn,
    category_name_en: row.category_name_en,
    name_bn: row.name_bn,
    name_en: row.name_en,
    description_bn: row.description_bn,
    description_en: row.description_en,
    price: row.price,
    salePrice: row.sale_price,
    isFeatured: !!row.is_featured,
    isNew: !!row.is_new,
    isDemo: !!row.is_demo,
    status: row.status,
    images,
    variants,
  }
}

// Loads images + variants for a list of product rows (2 queries total, not 2 per product)
export async function attachMedia(rows) {
  if (!rows.length) return []
  const ids = rows.map((r) => r.id)
  const [imgs] = await pool.query(
    'SELECT product_id, url FROM product_images WHERE product_id IN (?) ORDER BY sort_order, id',
    [ids]
  )
  const [vars] = await pool.query(
    'SELECT id, product_id, size, color, stock FROM product_variants WHERE product_id IN (?) ORDER BY id',
    [ids]
  )
  return rows.map((r) =>
    mapProduct(
      r,
      imgs.filter((i) => i.product_id === r.id).map((i) => i.url),
      vars.filter((v) => v.product_id === r.id).map(({ id, size, color, stock }) => ({ id, size, color, stock }))
    )
  )
}

export const PRODUCT_SELECT = `SELECT p.*, c.slug AS category_slug, c.name_bn AS category_name_bn, c.name_en AS category_name_en
  FROM products p JOIN categories c ON c.id = p.category_id`

export async function getSettings() {
  const [rows] = await pool.query('SELECT setting_key, setting_value FROM site_settings')
  return Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]))
}
