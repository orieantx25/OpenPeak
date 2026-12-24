import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import App from './App.tsx'
import { ready } from './pages.ts'
export { pageMeta, routes } from './lib/seo.ts'
export { SITE } from './site.ts'
/** Draws one page as plain HTML, so search engines and slow phones get the words at once. */
export async function render(path: string) { await ready(path); return renderToString(<StaticRouter location={path}><App /></StaticRouter>) }
