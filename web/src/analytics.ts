import { SHARED, SITE } from './site.ts'

declare global { interface Window { dataLayer?: unknown[] } interface Navigator { globalPrivacyControl?: boolean } }
/** Where a visitor's "do not count me" choice is kept. */
export const CHOICE = 'count-visits'
// Places whose law asks for a yes before an analytics cookie is set: the EU and its neighbours, the UK and Switzerland.
const ASK_FIRST = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH']

/** Google Analytics, on the live site only: not in the shared preview, in development or on someone's own computer. */
export function countVisits() {
  if (SHARED || !import.meta.env.PROD || !SITE.analytics || /^(localhost|127\.|\[::1\])/.test(location.hostname)) return
  if (navigator.globalPrivacyControl || localStorage.getItem(CHOICE) === '"off"') return
  const queue = (window.dataLayer ??= [])
  // Google's script reads the arguments object itself, so a plain array would be ignored.
  function gtag(..._: unknown[]) { queue.push(arguments) } // eslint-disable-line prefer-rest-params
  const off = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }
  gtag('consent', 'default', { ...off, analytics_storage: 'denied', region: ASK_FIRST })
  gtag('consent', 'default', { ...off, analytics_storage: 'granted' })
  gtag('js', new Date())
  // Later pages are counted by Google's own "page changes based on browser history events" setting, which is on unless switched off.
  gtag('config', SITE.analytics, { allow_google_signals: false, allow_ad_personalization_signals: false })
  const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${SITE.analytics}`; document.head.append(s)
}
