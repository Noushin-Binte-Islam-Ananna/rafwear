import { Link } from 'react-router-dom'
import { ASSETS } from '../config/assets.js'
import { useSettings } from '../context/SettingsContext.jsx'

// The logo is white-on-transparent, so it must sit on a black surface (header / footer).
export default function Logo({ variant = 'wordmark' }) {
  const { settings } = useSettings()
  const full = variant === 'full'
  const src = settings.logo_image || (full ? ASSETS.logoFull : ASSETS.logoWordmark)
  return (
    <Link to="/" aria-label="RAFWEAR" className="inline-flex items-center">
      <img src={src} alt="RAFWEAR" className={full ? 'h-28 w-auto' : 'h-5 w-auto sm:h-6'} />
    </Link>
  )
}
