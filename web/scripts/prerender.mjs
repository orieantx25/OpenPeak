// Writes one finished HTML file per page into dist, with its own title, description and structured data.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url))
const { render, routes, pageMeta, SITE } = await import('../dist-ssr/entry-server.js')
const shell = readFileSync(at('dist/index.html'), 'utf8')
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

function page(path, html, meta) {
  const url = SITE.url && path !== '/404' ? SITE.url + (path === '/' ? '/' : path) : '', type = path.startsWith('/articles/') ? 'article' : 'website'
  const head = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    ...(path === '/404' ? ['<meta name="robots" content="noindex" />'] : []),
    `<meta property="og:title" content="${esc(meta.title)}" />`, `<meta property="og:description" content="${esc(meta.description)}" />`,
    `<meta property="og:type" content="${type}" />`, `<meta property="og:site_name" content="${esc(SITE.name)}" />`, '<meta name="twitter:card" content="summary_large_image" />',
    ...(url ? [`<link rel="canonical" href="${esc(url)}" />`, `<meta property="og:url" content="${esc(url)}" />`, `<meta property="og:image" content="${esc(SITE.url)}/social.png" />`] : []),
    ...(meta.jsonLd ? [`<script type="application/ld+json">${JSON.stringify(meta.jsonLd).replaceAll('<', '\\u003c')}</script>`] : []),
  ].join('\n    ')
  // Replacements are functions, because page text can hold "$" signs that a plain string would treat as a pattern.
  const out = shell.replace(/\s*<meta name="(description|claude:search)"[^>]*>/g, '').replace(/<title>.*?<\/title>/, () => head).replace('<div id="root"></div>', () => `<div id="root">${html}</div>`)
  const file = at(path === '/' ? 'dist/index.html' : `dist${path}.html`)
  mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, out)
}

const all = routes()
for (const path of all) page(path, await render(path), pageMeta(path))
page('/404', await render('/404'), { title: `Page not found | ${SITE.name}`, description: 'This page does not exist.' })
if (SITE.url) {
  const date = (p) => { const d = pageMeta(p).jsonLd?.dateModified; return d ? `<lastmod>${d.slice(0, 10)}</lastmod>` : '' }
  writeFileSync(at('dist/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.map((p) => `  <url><loc>${esc(SITE.url + p)}</loc>${date(p)}</url>`).join('\n')}\n</urlset>\n`)
}
writeFileSync(at('dist/robots.txt'), `User-agent: *\nAllow: /\n${SITE.url ? `Sitemap: ${SITE.url}/sitemap.xml\n` : ''}`)
copyFileSync(at('vercel.json'), at('dist/vercel.json'))
rmSync(at('dist-ssr'), { recursive: true })
console.log(`${all.length} pages written.${SITE.url ? '' : ' No sitemap or canonical links: set SITE_URL to the live address and build again.'}`)
