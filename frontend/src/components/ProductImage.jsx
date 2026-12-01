import { useState } from 'react'
import { ASSETS } from '../config/assets.js'

// Shows the image; if it fails to load, falls back to the placeholder instead of a broken icon.
export default function ProductImage({ src, alt = '', className = '', ...rest }) {
  const [failed, setFailed] = useState(false)
  return <img src={failed || !src ? ASSETS.genericPlaceholder : src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={className} {...rest} />
}
