import type { ComponentType } from 'react'
import { loadArticle } from './pages/articles.tsx'
import { Landing } from './pages/landing.tsx'

/* The front page comes with the first download. Every other page is fetched when it is needed, or when a link to it is pointed at. */
const FILES = { companies: () => import('./pages/companies.tsx'), labs: () => import('./pages/labs.tsx'), more: () => import('./pages/more.tsx'), articles: () => import('./pages/articles.tsx'), missing: () => import('./pages/missing.tsx'), legal: () => import('./pages/legal.tsx') }
type File = keyof typeof FILES
const PAGES: [RegExp, File, string][] = [
  [/^\/overview\/?$/, 'companies', 'Home'], [/^\/companies\/?$/, 'companies', 'Companies'], [/^\/companies\/[\w-]+\/?$/, 'companies', 'CompanyPage'], [/^\/turnaround\/?$/, 'labs', 'Turnaround'], [/^\/buyout\/?$/, 'labs', 'Buyout'],
  [/^\/deals\/?$/, 'more', 'Deals'], [/^\/outlook\/?$/, 'more', 'OutlookPage'], [/^\/startups\/?$/, 'more', 'Startups'], [/^\/your-company\/?$/, 'more', 'Yours'], [/^\/method\/?$/, 'more', 'Method'],
  [/^\/articles\/?$/, 'articles', 'Articles'], [/^\/articles\/[\w-]+\/?$/, 'articles', 'Article'], [/^\/privacy\/?$/, 'legal', 'Privacy'], [/^\/terms\/?$/, 'legal', 'Terms'],
]
const loaded: Partial<Record<File, Record<string, unknown>>> = {}
const find = (path: string): [RegExp, File, string] => PAGES.find(([r]) => r.test(path.split(/[?#]/)[0])) ?? [/./, 'missing', 'NotFound']
/** Fetches everything a page needs. Call it before showing the page. */
export async function ready(path: string) { if (path === '/') return; const [, file] = find(path); await Promise.all([loaded[file] ?? FILES[file]().then((m) => { loaded[file] = m }), loadArticle(path)]) }
export const isReady = (path: string) => path === '/' || !!loaded[find(path)[1]]
export const pageFor = (path: string): ComponentType => { if (path === '/') return Landing; const [, file, name] = find(path); return loaded[file]![name] as ComponentType }
