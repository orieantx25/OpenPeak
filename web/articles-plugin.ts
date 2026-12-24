import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'

const DIR = fileURLToPath(new URL('../articles', import.meta.url)), ID = 'virtual:articles'
export const TOPICS = ['Basics', 'Reading accounts', 'Private equity', 'Turnarounds', 'Startups', 'Company stories']
/** Splits "key: value" front matter from the text. Throws with the file name so a bad article stops the build. */
export function readArticle(slug: string, text: string) {
  const m = text.replace(/^\ufeff/, '').replaceAll('\r\n', '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/); if (!m) throw new Error(`${slug}.md: no front matter between --- lines`)
  const f = Object.fromEntries(m[1].split('\n').filter((l) => l.includes(':')).map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim().replace(/^(["'])(.*)\1$/, '$2')])), list = (s = '') => s.split(',').map((x) => x.trim()).filter(Boolean)
  for (const k of ['title', 'description', 'date', 'topic']) if (!f[k]) throw new Error(`${slug}.md: "${k}" is missing`)
  if (!TOPICS.includes(f.topic)) throw new Error(`${slug}.md: topic "${f.topic}" is not one of ${TOPICS.join(', ')}`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) throw new Error(`${slug}.md: date must look like 2026-12-23`)
  return { meta: { slug, title: f.title, description: f.description, date: f.date, topic: f.topic, companies: list(f.companies), keywords: list(f.keywords), minutes: Math.max(1, Math.round(m[2].split(/\s+/).length / 220)) }, body: m[2].trim() }
}
/** Gives the site a light list of articles, and loads each article's text only when it is opened. */
export function articles(): Plugin {
  return {
    name: 'articles',
    resolveId: (id) => id === ID || id.startsWith(`${ID}/`) ? `\0${id}` : undefined,
    load(id) {
      if (!id.startsWith(`\0${ID}`)) return
      const slugs = readdirSync(DIR).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => f.slice(0, -3)), slug = id.slice(ID.length + 2)
      const read = (s: string) => { const file = `${DIR}/${s}.md`; this.addWatchFile(file); return readArticle(s, readFileSync(file, 'utf8')) }
      if (slug) return `export default ${JSON.stringify(read(slug).body)}`
      const metas = slugs.map((s) => read(s).meta).sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))
      return `export const metas = ${JSON.stringify(metas)}\nexport const bodies = {${slugs.map((s) => `${JSON.stringify(s)}: () => import(${JSON.stringify(`${ID}/${s}`)})`).join(',')}}`
    },
  }
}
