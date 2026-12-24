import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { articles } from './articles-plugin.ts'

// A library holds the "unreadable character" sign itself, which some hosts take for a damaged file. This spells it out.
const plainText: Plugin = { name: 'plain-text', enforce: 'post', transformIndexHtml: (h) => h.replace(/\s*<(script src="[^"]*theme\.js"><\/script>|link [^>]*(favicon|icon-180|webmanifest)[^>]*>)/g, ''), generateBundle(_, bundle) { for (const f of Object.values(bundle)) if (f.type === 'chunk') f.code = f.code.replaceAll('`\ufffd`', 'String.fromCharCode(65533)') } }

// The live address. Vercel names the project's own domain by itself, so SITE_URL is only needed elsewhere.
const address = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')

// `--mode preview` makes one self-contained HTML file for sharing before launch.
export default defineConfig(({ mode }) => ({
  plugins: [articles(), react(), tailwindcss(), ...(mode === 'preview' ? [plainText, viteSingleFile()] : [])],
  build: { outDir: mode === 'preview' ? 'dist-preview' : 'dist', chunkSizeWarningLimit: 900 },
  define: { __SITE_URL__: JSON.stringify(address.replace(/\/$/, '')), __SHARED__: JSON.stringify(mode === 'preview') },
}))
