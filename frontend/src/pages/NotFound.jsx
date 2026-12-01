import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext.jsx'
import { usePageTitle } from '../utils/helpers.js'

export default function NotFound() {
  const { t } = useLanguage()
  usePageTitle(t('notFound.title'))
  return (
    <div className="container-page max-w-xl py-24 text-center">
      <p className="text-5xl font-bold text-clay">404</p>
      <h1 className="mt-3 text-lg font-bold sm:text-xl">{t('notFound.title')}</h1>
      <p className="mt-2 text-muted">{t('notFound.text')}</p>
      <Link to="/" className="btn-primary mt-8">{t('common.backHome')}</Link>
    </div>
  )
}
