import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { readArticle } from '../articles-plugin.ts'
import { byId } from './data.ts'
import { GUIDES } from './guides.tsx'
import { pageMeta, routes } from './lib/seo.ts'

const files = readdirSync(new URL('../../articles', import.meta.url)).filter((f) => f.endsWith('.md') && f !== 'README.md')
const CHARTS = ['coins', 'sales', 'margin', 'profit', 'cash', 'balance', 'score', 'outlook'], WIDE = ['field', 'race', 'states']
test.each(files)('%s is ready to show', (file) => {
  const { meta, body } = readArticle(file.slice(0, -3), readFileSync(new URL(`../../articles/${file}`, import.meta.url), 'utf8'))
  expect(meta.title.length, 'title is cut off in search results').toBeLessThanOrEqual(65)
  expect(meta.description.length, 'description is cut off in search results').toBeLessThanOrEqual(165)
  expect(meta.companies.filter((c) => !byId(c))).toEqual([])
  const known = new Set(routes())
  expect([...body.matchAll(/\]\((\/[^)#?]*)/g)].map((m) => m[1]).filter((l) => !known.has(l)), 'links to pages that do not exist').toEqual([])
  for (const [, kind, id] of body.matchAll(/^\[\[(\w+)(?: ([\w-]+))?\]\]$/gm)) expect(WIDE.includes(kind) || (CHARTS.includes(kind) && !!byId(id)), `chart ${kind} ${id}`).toBe(true)
})
test('every page has its own title and description', () => {
  const all = routes().map((r) => pageMeta(r)!)
  expect(new Set(all.map((m) => m.description)).size).toBe(all.length)
  expect(all.filter((m) => m.title.length > 80 || m.description.length > 170).map((m) => m.title), 'too long for a search result').toEqual([])
  expect(new Set(all.map((m) => m.title)).size).toBe(all.length); expect(all.every((m) => m.description.length > 40)).toBe(true)
})
test('every tool guide points to articles that exist', () => {
  const known = new Set(routes())
  expect(Object.entries(GUIDES).flatMap(([p, g]) => [p, ...g.reads.map((r) => `/articles/${r}`)]).filter((l) => !known.has(l))).toEqual([])
})
