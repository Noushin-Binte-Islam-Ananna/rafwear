// All brand images are referenced here. To change one, replace the file or edit the path.
// The admin panel (Website Settings) can also override hero_image and logo_image.
// The logo files are WHITE on a transparent background: always place them on a black surface.
export const ASSETS = {
  hero: { src: '/assets/banners/rafwear-hero.png', width: 1672, height: 941 },
  logoWordmark: '/assets/brand/logo-wordmark.png', // header
  logoFull: '/assets/brand/logo-full.png',         // footer (mark + name + tagline)
  categoryImage: (slug) => `/assets/categories/${slug}.svg`,
  productPlaceholder: (slug) => `/assets/products/placeholder-${slug}.svg`,
  genericPlaceholder: '/assets/products/placeholder.svg',
}
export const CATEGORY_SLUGS = ['shirts', 't-shirts', 'jackets', 'hoodies']
