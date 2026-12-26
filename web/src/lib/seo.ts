import { metas } from 'virtual:articles'
import { byId, companies, startups } from '../data.ts'
import { SITE } from '../site.ts'
import { TOOLS } from '../tools.tsx'
import { biggest, industries, pairName, pairs } from '../topics.ts'
import type { Company } from './types.ts'
import { deriveAll, health } from './finance.ts'

/** What a search result shows, and the facts a search engine reads. `changed` is the day the page's content last changed, where that is known. */
export interface Meta { title: string; description: string; jsonLd?: object; changed?: string }
/* Titles start with the words people type. Descriptions say what the page answers. */
const PAGES: Record<string, [title: string, description: string, crumb: string]> = {
  '/': [`${SITE.name}: free financial analysis of Indian companies`, `See how healthy Indian companies and startups are, what is wrong and what could fix it, read from their own audited accounts. Free, by ${SITE.owner}.`, SITE.name],
  '/overview': ['Indian companies at a glance', 'Indian companies drawn as a mountain range: who is healthy, where every ₹100 of sales goes and who is growing fastest.', 'Overview'],
  '/about': [`About ${SITE.name}, by ${SITE.owner}`, `${SITE.name} turns the accounts of Indian companies into pictures and plain words. Meet ${SITE.owner}, the lab that makes it, and its other tools.`, 'About'],
  '/privacy': ['Privacy', 'This site has no accounts and no adverts. It counts visits with Google Analytics, and files you upload stay in your browser.', 'Privacy'],
  '/terms': ['Terms of use', 'How you may use the site, how accurate it is, and why nothing here is investment advice.', 'Terms of use'],
  '/companies': [`${companies.length} Indian companies ranked by financial health`, 'Compare Indian companies on revenue, growth, profit, debt and cash. Each has a health score, with every figure linked to its annual report.', 'Companies'],
  '/startups': ['Indian startups: profit, cash burn and runway', `Which of ${startups.length} listed Indian startups are profitable, which burn cash, and how many months of runway each has left, from audited accounts.`, 'Startups'],
  '/outlook': ['Two-year financial outlook for Indian companies', 'Which Indian companies can cover their interest two years from now? See the range of likely sales and margins, with the test results shown.', 'Outlook'],
  '/turnaround': ['Business turnaround simulator, free online', 'Move prices, costs and debt, and see five years of profit and cash change. Starts from the real accounts of Indian companies, or your own.', 'Turnaround simulator'],
  '/buyout': ['LBO calculator for Indian companies, in rupees', 'A free leveraged buyout calculator. Set the price, debt and exit, and see IRR, money multiple and debt repaid, from real Indian accounts.', 'Buyout calculator'],
  '/deals': ['Private equity deals, buyouts and IPOs in India', 'Buyouts, private equity exits, stock market listings and takeovers behind Indian companies, with the size, the buyer and the source of each.', 'Deals'],
  '/articles': ['Business finance and private equity, explained', 'Learn to read accounts, understand private equity and follow Indian startups and turnarounds, with real figures.', 'Articles'],
  '/method': ['Method and sources', 'Where every figure comes from, how the health score works and what the site does not do.', 'Method'],
  '/your-company': ['Free financial health check for your company', 'Choose your annual report PDF or fill in one sheet, and get a health score, warning signs and an outlook. The file never leaves your browser.', 'Your company'],
}
export const routes = () => [...Object.keys(PAGES), ...industries.map((i) => `/industries/${i.slug}`), ...pairs.map((p) => `/compare/${p.slug}`), ...companies.map((c) => `/companies/${c.id}`), ...metas.map((m) => `/articles/${m.slug}`)]

const crore = (v: number) => `₹${Math.round(Math.abs(v)).toLocaleString('en-IN')} crore`, at = (p: string) => SITE.url + p
const LAB = { '@type': 'Organization', ...(SITE.url && { '@id': `${SITE.url}/#maker` }), name: SITE.owner, url: SITE.ownerUrl, sameAs: SITE.socials.map((s) => s[1]) }
const graph = (...parts: object[]) => ({ '@context': 'https://schema.org', '@graph': parts })
/** The way to a page, which search results can show in place of its address. It needs the live address. */
const trail = (...steps: [name: string, path: string][]) => SITE.url ? [{ '@type': 'BreadcrumbList', itemListElement: [[SITE.name, '/'] as [string, string], ...steps].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: at(path) })) }] : []
const listOf = (name: string, list: Company[]) => SITE.url ? [{ '@type': 'ItemList', name, numberOfItems: list.length, itemListElement: list.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.short, url: at(`/companies/${c.id}`) })) }] : []
const names = (xs: string[]) => xs.join(', ').replace(/, ([^,]*)$/, ' and $1')
const read = (...cs: Company[]) => cs.flatMap((c) => c.sources.map((s) => s.retrieved)).sort().at(-1)

function about(c: Company): Meta {
  const ds = deriveAll(c), d = ds.at(-1)!, h = health(ds)
  const sold = d.revenue === null ? '' : `revenue ${crore(d.revenue)}${d.growth === null ? '' : ` (${d.growth >= 0 ? 'up' : 'down'} ${Math.abs(d.growth).toFixed(0)}%)`}`, made = d.netProfit === null ? '' : `net ${d.netProfit >= 0 ? 'profit' : 'loss'} ${crore(d.netProfit)}`
  return { title: `${c.short} revenue, profit and debt, ${d.fy}`, changed: read(c), description: `${c.short} in ${d.fy}: ${[sold, made, h.score === null ? '' : `health ${h.score} of 100`].filter(Boolean).join(', ')}. Debt, cash, warning signs and outlook, from its annual report.`,
    jsonLd: graph({ '@type': 'WebPage', name: `${c.short} financial analysis`, about: { '@type': 'Corporation', name: c.name, alternateName: c.short, url: c.website }, publisher: LAB }, ...trail(['Companies', '/companies'], [c.short, `/companies/${c.id}`])) }
}
export function pageMeta(path: string): Meta | null {
  const p = path.replace(/(.)\/$/, '$1'), [, area, id] = p.split('/'), m = plain(p, area, id)
  return m && { ...m, title: p === '/' || m.title.includes(SITE.name) ? m.title : `${m.title} | ${SITE.name}` }
}
function plain(p: string, area: string, id: string): Meta | null {
  if (PAGES[p]) {
    const [title, description, crumb] = PAGES[p], tool = TOOLS.some((t) => t[0] === p && p !== '/deals'), here = p === '/' ? [] : trail([crumb, p])
    const kind = p === '/' ? [{ '@type': 'WebSite', name: SITE.name, description, inLanguage: 'en-IN', publisher: LAB, ...(SITE.url && { url: at('/') }) }]
      : tool ? [{ '@type': 'WebApplication', name: `${SITE.name} ${crumb.toLowerCase()}`, description, applicationCategory: 'FinanceApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'INR' }, publisher: LAB, ...(SITE.url && { url: at(p) }) }]
      : p === '/about' ? [{ '@type': 'AboutPage', name: title, description, publisher: LAB }] : p === '/companies' ? listOf(title, companies) : []
    return { title, description, ...(kind.length + here.length && { jsonLd: graph(...kind, ...here) }) }
  }
  const c = area === 'companies' ? byId(id) : undefined; if (c) return about(c)
  const i = area === 'industries' ? industries.find((x) => x.slug === id) : undefined
  if (i) { const list = biggest(i), title = `${i.heading} compared`; return { title, changed: read(...list), description: `${names([...list.slice(0, 3).map((x) => x.short), ...(list.length > 3 ? ['others'] : [])])}: revenue, growth, profit, debt and health scores side by side, from audited accounts.`, jsonLd: graph({ '@type': 'CollectionPage', name: title, publisher: LAB }, ...listOf(i.heading, list), ...trail(['Companies', '/companies'], [i.name, p])) } }
  const v = area === 'compare' ? pairs.find((x) => x.slug === id) : undefined
  if (v) return { title: `${pairName(v)}: revenue, profit and debt`, changed: read(v.a, v.b), description: `${v.a.short} or ${v.b.short}: which is bigger, more profitable, growing faster and deeper in debt? Compared in ${v.fy} from their own audited accounts.`, jsonLd: graph({ '@type': 'WebPage', name: pairName(v), about: [v.a, v.b].map((x) => ({ '@type': 'Corporation', name: x.name, alternateName: x.short, url: x.website })), publisher: LAB }, ...trail(['Companies', '/companies'], [pairName(v), p])) }
  const a = area === 'articles' ? metas.find((m) => m.slug === id) : undefined; if (!a) return null
  return { title: a.title, description: a.description, changed: a.date, jsonLd: graph({ '@type': 'Article', headline: a.title, description: a.description, datePublished: `${a.date}T09:00:00+05:30`, dateModified: `${a.date}T09:00:00+05:30`, author: LAB, publisher: LAB, keywords: a.keywords.join(', '), ...(SITE.url && { image: [at('/social.png')], mainEntityOfPage: at(p) }) }, ...trail(['Articles', '/articles'], [a.title, p])) }
}
