import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
import './index.css'
import { countVisits } from './analytics.ts'
import App from './App.tsx'
import { ready } from './pages.ts'
import { isPhone } from './phone/use-phone.ts'
import { SHARED } from './site.ts'
// The single shared file has no server behind it, so its pages live in memory.
const start = location.hash.startsWith('#/') ? location.hash.slice(1) : '/'
// The page's code is fetched first, so the page built for search engines is not replaced by a blank.
const phone = isPhone()
await ready(SHARED ? start : location.pathname, phone)
if (phone) document.documentElement.dataset.phone = ''
createRoot(document.getElementById('root')!).render(<StrictMode>{SHARED ? <MemoryRouter initialEntries={[start]}><App onPhone={phone} /></MemoryRouter> : <BrowserRouter><App onPhone={phone} /></BrowserRouter>}</StrictMode>)
requestAnimationFrame(() => { delete document.documentElement.dataset.wait })
try { countVisits() } catch { /* the site works without it */ }
