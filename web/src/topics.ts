import { brief, byId } from './data.ts'
import { INDUSTRIES, inIndustry } from './groups.tsx'
import { deriveAll, health, type Derived } from './lib/finance.ts'
import type { Company } from './lib/types.ts'

/* ---------- Industry pages ---------- */
/** For each industry: the page's heading, and what one of its companies is called in a sentence. */
const WORDS: Record<string, [heading: string, kind: string]> = {
  'Apps and marketplaces': ['India’s app and marketplace companies', 'app and marketplace'], 'Payments and finance apps': ['India’s payment and fintech companies', 'payment and fintech'],
  'Software and IT': ['India’s software and IT companies', 'software and IT'], 'Shops, fashion and restaurants': ['India’s retail, fashion and restaurant companies', 'retail, fashion and restaurant'],
  'Food and everyday goods': ['India’s food and consumer goods companies', 'food and consumer goods'], 'Vehicles': ['India’s vehicle and EV companies', 'vehicle and EV'],
  'Travel and offices': ['India’s travel, hotel and coworking companies', 'travel, hotel and coworking'], 'Homes and building': ['India’s paint, cement and home companies', 'paint, cement and home'],
  'Energy and metals': ['India’s energy, power and metal companies', 'energy, power and metal'], 'Medicines and machines': ['India’s pharma, electronics and machine companies', 'pharma, electronics and machine'],
  'Telecom and transport': ['India’s telecom, port and delivery companies', 'telecom, port and delivery'],
}
export interface Industry { slug: string; name: string; heading: string; kind: string }
export const industries: Industry[] = INDUSTRIES.map((name) => ({ name, slug: name.toLowerCase().replace(/[^a-z]+/g, '-'), heading: WORDS[name]?.[0] ?? name, kind: WORDS[name]?.[1] ?? name.toLowerCase() }))
export const industryOf = (c: Company) => industries.find((i) => i.name === (c.industry ?? 'Other'))
/** The names people know best come first: the largest by sales. */
export const biggest = (i: Industry) => [...inIndustry(i.name)].sort((a, b) => (deriveAll(b).at(-1)!.revenue ?? 0) - (deriveAll(a).at(-1)!.revenue ?? 0))

/* ---------- Two companies side by side ---------- */
/** Pairs that really compete, with anything that makes the comparison less than fair. */
const PAIRS: [a: string, b: string, note?: string][] = [
  ['swiggy', 'eternal', 'Eternal’s Blinkit began to sell its own stock in FY26, so its sales now count the full price of those goods. Its growth is not like for like.'], ['ola-electric', 'ather'], ['airtel', 'vodafone-idea', 'Airtel also earns in Africa and from towers. Vodafone Idea works only in India.'], ['paytm', 'mobikwik'], ['hcltech', 'wipro'], ['tech-mahindra', 'ltimindtree'], ['dabur', 'marico'], ['tata-steel', 'jsw-steel', 'Tata Steel also has large plants in the Netherlands and Britain.'], ['ntpc', 'tata-power'],
  ['hero', 'eicher'], ['sun-pharma', 'cipla'], ['titan', 'bluestone', 'Titan sells watches and eyewear as well as jewellery.'], ['dmart', 'v-mart'], ['devyani', 'sapphire-foods', 'The two have agreed to combine. When Sapphire’s FY26 accounts were signed, the merger still needed official approvals.'], ['awfis', 'smartworks'], ['easemytrip', 'ixigo'], ['havells', 'polycab'], ['dixon', 'kaynes'],
]
export interface Pair { slug: string; a: Company; b: Company; note?: string; fy: string; years: string[]; da: Derived; db: Derived; sa: number | null; sb: number | null; all: [Derived[], Derived[]] }
export const pairs: Pair[] = PAIRS.flatMap(([x, y, note]) => {
  const a = byId(x), b = byId(y); if (!a || !b) return []
  // Both are read in the same years, so a late report on one side does not tilt the comparison.
  const A = deriveAll(a), B = deriveAll(b), years = A.map((d) => d.fy).filter((f) => B.some((d) => d.fy === f)), fy = years.at(-1); if (!fy) return []
  const cut = (ds: Derived[]) => ds.slice(0, ds.findIndex((d) => d.fy === fy) + 1), ca = cut(A), cb = cut(B)
  return [{ slug: `${x}-vs-${y}`, a, b, note, fy, years, da: ca.at(-1)!, db: cb.at(-1)!, sa: health(ca).score, sb: health(cb).score, all: [years.map((f) => A.find((d) => d.fy === f)!), years.map((f) => B.find((d) => d.fy === f)!)] as [Derived[], Derived[]] }]
})
/** People search for Zomato, not Eternal, so the better known name is shown beside the legal one. */
export const pairName = (p: Pair) => `${p.a.short} vs ${p.b.short}`
export const pairShort = (p: Pair) => `${brief(p.a)} and ${brief(p.b)}`
export const pairsOf = (id: string) => pairs.filter((p) => p.a.id === id || p.b.id === id)

/* ---------- InfraNova Labs ---------- */
/** The lab's products, in its own words cut short. The third part is how far along each one is. */
export const LAB_PRODUCTS: [name: string, what: string, state: string, page: string][] = [
  ['Split Flow', 'Split bills and keep track of shared expenses with friends, flatmates and fellow travellers.', 'Live', 'https://splitflow.infranovalabs.com'],
  ['Schemes & Funding', 'A guide to government schemes and startup funding, with the steps to apply.', 'See its page', 'https://infranovalabs.com/products/schemes-and-funding'],
  ['Sentinel', 'Watches over the security of small teams that have no security department.', 'Early testers', 'https://infranovalabs.com/products/sentinel'],
  ['Helix IDE', 'A focused place to write code, for developers who want less clutter.', 'In progress', 'https://infranovalabs.com/products/helix-ide'],
  ['Analytics Tool', 'Answers questions about your data without a heavy business dashboard.', 'See its page', 'https://infranovalabs.com/products/analytics-tool'],
  ['Marketing Automation Suite', 'Plans campaigns and keeps in touch with customers with less repeated work.', 'See its page', 'https://infranovalabs.com/products/marketing-automation'],
]
