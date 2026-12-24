import { metas } from 'virtual:articles'
import { byId, companies } from '../data.ts'
import { SITE } from '../site.ts'
import { deriveAll, verdict } from './finance.ts'

export interface Meta { title: string; description: string; jsonLd?: object }
const PAGES: Record<string, [string, string]> = {
  '/': [`${SITE.name}: ${SITE.tagline}`, 'Open up Indian companies and startups: their health, weak spots and what could fix them, read from their own audited accounts. Free to use.'],
  '/overview': ['Indian companies at a glance', 'Indian companies drawn as a mountain range: who is healthy, where every ₹100 of sales goes and who is growing fastest.'],
  '/privacy': ['Privacy', 'This site has no accounts, no cookies and no tracking. Files you upload stay in your browser.'],
  '/terms': ['Terms of use', 'How you may use the site, how accurate it is, and why nothing here is investment advice.'],
  '/companies': ['Indian companies ranked by financial health', 'Compare Indian companies on growth, profit, debt and cash. Each has a health score, with every figure linked to its annual report.'],
  '/startups': ['Indian startups with open books', 'Which listed Indian startups pay their own way, which burn cash, and how many months it lasts.'],
  '/outlook': ['Two-year outlook for Indian companies', 'Which companies can cover their interest two years from now, with the test results shown.'],
  '/turnaround': ['Turnaround simulator for Indian companies', 'Move prices, costs and debt, and see five years of a company’s results change.'],
  '/buyout': ['Buyout calculator for Indian companies', 'Set the price, debt and exit of a leveraged buyout, and see the yearly return.'],
  '/deals': ['Indian deals: buyouts, exits and listings', 'Buyouts, private equity exits, stock market listings and takeovers behind Indian companies, each with its source.'],
  '/articles': ['Plain-English articles on Indian business finance', 'Learn to read accounts, understand private equity and follow Indian startups and turnarounds, with real figures.'],
  '/method': ['Method and sources', 'Where every figure comes from, how the health score works and what the site does not do.'],
  '/your-company': ['Analyse your own company', 'Fill in one sheet and get the full analysis for your own business. The file never leaves your browser.'],
}
export const routes = () => [...Object.keys(PAGES), ...companies.map((c) => `/companies/${c.id}`), ...metas.map((m) => `/articles/${m.slug}`)]
export function pageMeta(path: string): Meta | null {
  const p = path.replace(/(.)\/$/, '$1'), end = ` | ${SITE.name}`, [, area, id] = p.split('/')
  if (PAGES[p]) return { title: p === '/' ? PAGES[p][0] : PAGES[p][0] + end, description: PAGES[p][1], jsonLd: p === '/' ? { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, description: PAGES[p][1], ...(SITE.url && { url: SITE.url }) } : undefined }
  const c = area === 'companies' ? byId(id) : undefined
  if (c) return { title: `${c.short} financial analysis: health, debt and outlook${end}`, description: `${c.sector}. ${verdict(deriveAll(c))}` }
  const a = area === 'articles' ? metas.find((m) => m.slug === id) : undefined; if (!a) return null
  const org = { '@type': 'Organization', name: SITE.owner, url: SITE.ownerUrl }
  return { title: a.title + end, description: a.description, jsonLd: { '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.description, datePublished: `${a.date}T09:00:00+05:30`, dateModified: `${a.date}T09:00:00+05:30`, author: org, publisher: org, keywords: a.keywords.join(', '), ...(SITE.url && { image: [`${SITE.url}/social.png`], mainEntityOfPage: `${SITE.url}${p}` }) } }
}
