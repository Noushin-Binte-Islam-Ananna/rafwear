// DEMO products used only when the backend is not running. They are clearly labelled "Demo" in the UI.
const v = (id, sizes, color, stock = 5) => sizes.map((size) => ({ id: `demo-${id}-${size}-${color}`, size, color, stock }))
const base = { description_bn: 'এটি একটি ডেমো পণ্য। আসল পণ্য অ্যাডমিন প্যানেল থেকে যুক্ত করুন।', description_en: 'This is a demo product. Add real products from the admin panel.', images: [], isDemo: true }

export const demoCategories = [
  { id: 1, slug: 'shirts', name_bn: 'শার্ট', name_en: 'Shirts' },
  { id: 2, slug: 't-shirts', name_bn: 'টি-শার্ট', name_en: 'T-Shirts' },
  { id: 3, slug: 'jackets', name_bn: 'জ্যাকেট', name_en: 'Jackets' },
  { id: 4, slug: 'hoodies', name_bn: 'হুডি', name_en: 'Hoodies' },
]

export const demoProducts = [
  { ...base, id: 'd1', slug: 'demo-black-tee', categorySlug: 't-shirts', name_bn: 'ডেমো ব্ল্যাক টি-শার্ট', name_en: 'Demo Black Tee', price: 850, salePrice: null, isFeatured: true, isNew: true, variants: v(1, ['M', 'L', 'XL'], 'Black') },
  { ...base, id: 'd2', slug: 'demo-white-tee', categorySlug: 't-shirts', name_bn: 'ডেমো হোয়াইট টি-শার্ট', name_en: 'Demo White Tee', price: 850, salePrice: 750, isFeatured: true, isNew: false, variants: [...v(2, ['M', 'L'], 'White'), { id: 'demo-2-XL-White', size: 'XL', color: 'White', stock: 0 }] },
  { ...base, id: 'd3', slug: 'demo-black-hoodie', categorySlug: 'hoodies', name_bn: 'ডেমো ব্ল্যাক হুডি', name_en: 'Demo Black Hoodie', price: 1800, salePrice: null, isFeatured: true, isNew: true, variants: v(3, ['M', 'L', 'XL'], 'Black', 3) },
  { ...base, id: 'd4', slug: 'demo-grey-hoodie', categorySlug: 'hoodies', name_bn: 'ডেমো গ্রে হুডি', name_en: 'Demo Grey Hoodie', price: 1800, salePrice: 1500, isFeatured: true, isNew: false, variants: v(4, ['M', 'L'], 'Grey') },
  { ...base, id: 'd5', slug: 'demo-black-shirt', categorySlug: 'shirts', name_bn: 'ডেমো ব্ল্যাক শার্ট', name_en: 'Demo Black Shirt', price: 1400, salePrice: null, isFeatured: true, isNew: false, variants: v(5, ['M', 'L'], 'Black') },
  { ...base, id: 'd6', slug: 'demo-beige-shirt', categorySlug: 'shirts', name_bn: 'ডেমো বেইজ শার্ট', name_en: 'Demo Beige Shirt', price: 1400, salePrice: null, isFeatured: false, isNew: true, variants: v(6, ['M', 'L'], 'Beige') },
  { ...base, id: 'd7', slug: 'demo-black-jacket', categorySlug: 'jackets', name_bn: 'ডেমো ব্ল্যাক জ্যাকেট', name_en: 'Demo Black Jacket', price: 2800, salePrice: null, isFeatured: true, isNew: true, variants: v(7, ['M', 'L'], 'Black', 4) },
  { ...base, id: 'd8', slug: 'demo-grey-jacket', categorySlug: 'jackets', name_bn: 'ডেমো গ্রে জ্যাকেট', name_en: 'Demo Grey Jacket', price: 2800, salePrice: 2400, isFeatured: false, isNew: false, variants: v(8, ['M', 'L'], 'Grey', 4) },
]

const eff = (p) => (p.salePrice != null && p.salePrice < p.price ? p.salePrice : p.price)

const catName = Object.fromEntries(demoCategories.map((c) => [c.slug, c]))
demoProducts.forEach((p) => { p.category_name_bn = catName[p.categorySlug].name_bn; p.category_name_en = catName[p.categorySlug].name_en })

export function filterDemo(f = {}) {
  let list = demoProducts.filter((p) => {
    if (f.category && p.categorySlug !== f.category) return false
    if (f.q && !`${p.name_en} ${p.name_bn}`.toLowerCase().includes(f.q.toLowerCase())) return false
    if (f.minPrice !== undefined && f.minPrice !== '' && eff(p) < Number(f.minPrice)) return false
    if (f.maxPrice !== undefined && f.maxPrice !== '' && eff(p) > Number(f.maxPrice)) return false
    if (f.size && !p.variants.some((x) => x.size === f.size && x.stock > 0)) return false
    if (f.color && !p.variants.some((x) => x.color === f.color && x.stock > 0)) return false
    if (f.featured && !p.isFeatured) return false
    if (f.isNew && !p.isNew) return false
    return true
  })
  if (f.sort === 'price_asc') list = [...list].sort((a, b) => eff(a) - eff(b))
  if (f.sort === 'price_desc') list = [...list].sort((a, b) => eff(b) - eff(a))
  const limit = Number(f.limit) || 12
  const page = Number(f.page) || 1
  return { products: list.slice((page - 1) * limit, page * limit), total: list.length, page, limit }
}
