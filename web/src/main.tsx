import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { ready } from './pages.ts'
import { SHARED } from './site.ts'
// The single shared file has no server behind it, so its pages live in memory.
const start = location.hash.startsWith('#/') ? location.hash.slice(1) : '/'
// The page's code is fetched first, so the page built for search engines is not replaced by a blank.
await ready(SHARED ? start : location.pathname)
createRoot(document.getElementById('root')!).render(<StrictMode>{SHARED ? <MemoryRouter initialEntries={[start]}><App /></MemoryRouter> : <BrowserRouter><App /></BrowserRouter>}</StrictMode>)
