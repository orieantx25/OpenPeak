import type { ComponentType } from 'react'
import { loadArticle } from './pages/articles.tsx'

/* Each page is fetched when it is needed, or when a link to it is pointed at or touched. Phones have pages of their own, so neither kind of screen downloads the other's. */
const FILES = {
  landing: () => import('./pages/landing.tsx'), companies: () => import('./pages/companies.tsx'), labs: () => import('./pages/labs.tsx'), more: () => import('./pages/more.tsx'), articles: () => import('./pages/articles.tsx'), missing: () => import('./pages/missing.tsx'), topics: () => import('./pages/topics.tsx'), legal: () => import('./pages/legal.tsx'),
  'phone landing': () => import('./phone/landing.tsx'), 'phone overview': () => import('./phone/overview.tsx'), 'phone companies': () => import('./phone/companies.tsx'), 'phone company': () => import('./phone/company.tsx'), 'phone labs': () => import('./phone/labs.tsx'), 'phone more': () => import('./phone/more.tsx'), 'phone articles': () => import('./phone/articles.tsx'),
}
type File = keyof typeof FILES
type Place = [File, string]
/** The path, its page on a wide screen, and its page on a phone where that differs. */
const PAGES: [RegExp, Place, Place?][] = [
  [/^\/$/, ['landing', 'Landing'], ['phone landing', 'PhoneLanding']], [/^\/overview\/?$/, ['companies', 'Home'], ['phone overview', 'PhoneOverview']], [/^\/companies\/?$/, ['companies', 'Companies'], ['phone companies', 'PhoneCompanies']], [/^\/companies\/[\w-]+\/?$/, ['companies', 'CompanyPage'], ['phone company', 'PhoneCompany']],
  [/^\/turnaround\/?$/, ['labs', 'Turnaround'], ['phone labs', 'PhoneTurnaround']], [/^\/buyout\/?$/, ['labs', 'Buyout'], ['phone labs', 'PhoneBuyout']],
  [/^\/deals\/?$/, ['more', 'Deals'], ['phone more', 'PhoneDeals']], [/^\/outlook\/?$/, ['more', 'OutlookPage'], ['phone more', 'PhoneOutlook']], [/^\/startups\/?$/, ['more', 'Startups'], ['phone more', 'PhoneStartups']], [/^\/your-company\/?$/, ['more', 'Yours'], ['phone company', 'PhoneYours']], [/^\/method\/?$/, ['more', 'Method']],
  [/^\/articles\/?$/, ['articles', 'Articles'], ['phone articles', 'PhoneArticles']], [/^\/articles\/[\w-]+\/?$/, ['articles', 'Article'], ['phone articles', 'PhoneArticle']], [/^\/industries\/[\w-]+\/?$/, ['topics', 'IndustryPage']], [/^\/compare\/[\w-]+\/?$/, ['topics', 'ComparePage']], [/^\/about\/?$/, ['topics', 'AboutPage']], [/^\/privacy\/?$/, ['legal', 'Privacy']], [/^\/terms\/?$/, ['legal', 'Terms']],
]
const loaded: Partial<Record<File, Record<string, unknown>>> = {}
const find = (path: string, phone: boolean): Place => { const p = PAGES.find(([r]) => r.test(path.split(/[?#]/)[0])); return p ? (phone && p[2]) || p[1] : ['missing', 'NotFound'] }
/** Fetches everything a page needs. Call it before showing the page. */
export async function ready(path: string, phone = false) { const [file] = find(path, phone); await Promise.all([loaded[file] ?? FILES[file]().then((m) => { loaded[file] = m }), loadArticle(path)]) }
export const isReady = (path: string, phone = false) => !!loaded[find(path, phone)[0]]
export const pageFor = (path: string, phone = false): ComponentType => { const [file, name] = find(path, phone); return loaded[file]![name] as ComponentType }
