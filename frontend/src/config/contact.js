// ONE place for contact details. These are the defaults; the admin panel
// (Website Settings) can override every one of them without touching code.
export const CONTACT_DEFAULTS = {
  phone: '01914-547637',
  whatsapp: 'https://wa.me/8801914547637',
  email: 'ahmedrakib2024.1@gmail.com',
  facebook: 'https://www.facebook.com/RAFWEAR',
  messenger: 'https://m.me/RAFWEAR',
}

// "01914-547637" -> "+8801914547637" (Bangladesh country code 880)
export function telHref(phone) {
  const d = String(phone || '').replace(/\D/g, '')
  if (!d) return ''
  if (d.startsWith('880')) return `tel:+${d}`
  if (d.startsWith('0')) return `tel:+88${d}`
  return `tel:+880${d}`
}
