import { useLanguage } from '../context/LanguageContext.jsx'
import { useSettings } from '../context/SettingsContext.jsx'
import { usePageTitle } from '../utils/helpers.js'

const MAP = { about: 'about', shipping: 'policy_shipping', returns: 'policy_return', privacy: 'policy_privacy', terms: 'policy_terms' }

export default function StaticPage({ kind }) {
  const { t } = useLanguage()
  const { settings, st, contact } = useSettings()
  const title = t(`pages.${kind}.title`)
  usePageTitle(title)

  let body
  if (kind === 'contact') {
    const rows = [
      [t('store.phone'), contact.phone, contact.tel], [t('store.whatsapp'), 'WhatsApp', contact.whatsapp], [t('store.messenger'), 'Messenger', contact.messenger],
      [t('store.facebook'), 'Facebook', contact.facebook], [t('store.email'), contact.email, `mailto:${contact.email}`], [t('pages.contact.address'), st('contact_address'), ''],
    ].filter(([, v]) => v)
    body = (
      <>
        <p className="text-ink">{t('pages.contact.body')}</p>
        <dl className="mt-6 space-y-3">
          {rows.map(([label, v, href]) => (
            <div key={label}><dt className="text-sm text-muted">{label}</dt>
              <dd className="font-medium">{href ? <a className="underline" href={href} {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{v}</a> : v}</dd></div>
          ))}
        </dl>
      </>
    )
  } else {
    const custom = st(MAP[kind])
    body = <p className="whitespace-pre-line text-ink">{custom || (kind === 'about' ? t('pages.about.body') : t('pages.policyPlaceholder'))}</p>
  }
  return (
    <div className="container-page max-w-2xl py-14">
      <h1 className="text-xl font-bold sm:text-2xl">{title}</h1>
      <div className="mt-6">{body}</div>
    </div>
  )
}
