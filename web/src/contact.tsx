import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { SHARED, SITE } from './site.ts'
import { Drawing } from './tools.tsx'
import { Arrow } from './ui.tsx'

const ICONS: Record<string, string> = {
  LinkedIn: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  Instagram: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077',
  GitHub: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
  Reddit: 'M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z',
}
export const Socials = () => <ul className="flex gap-2" aria-label="Social media">{SITE.socials.map(([name, url]) => <li key={name}><a href={url} target="_blank" rel="noopener" aria-label={`${SITE.owner} on ${name}`} title={name} className="grid place-items-center size-11 rounded-full bg-[#fff7e6]/10 hover:bg-[#ffb21f] hover:text-[#170f3d] transition-colors"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={ICONS[name]} /></svg></a></li>)}</ul>

/** What people can ask for. The third entry is the hint in the message box; the fourth says whether a company name is needed; the last is its drawing. */
const TOPICS = [
  ['deep', 'Detailed analysis', 'What would you like to know about this company?', 'Which company?', 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13ZM15.500 15.500 20.500 20.500'],
  ['mine', 'Analyse my company', 'What does your business do, and what decision are you facing?', 'Your company’s name', 'M5 20V9l7-5 7 5v11ZM10 20v-6h4v6'],
  ['idea', 'Suggest a feature', 'What should we add or change?', '', 'M12 3a6 6 0 0 0-3.500 10.900V17h7v-3.100A6 6 0 0 0 12 3ZM10 20.500h4'],
  ['other', 'Something else', 'Write your message.', '', 'M4 5h16v11h-9l-4.500 4v-4H4Z'],
] as const
type Topic = (typeof TOPICS)[number][0]
/** Any page can open the form with a topic and a company already filled in. */
export const ask = (topic: Topic, company = '') => dispatchEvent(new CustomEvent('ask', { detail: { topic, company } }))
export const AskLink = ({ topic, company, className = 'link', children }: { topic: Topic; company?: string; className?: string; children: ReactNode }) => <a className={className} href="#contact" onClick={(e) => { e.preventDefault(); ask(topic, company) }}>{children}</a>

export interface Asked { topic: Topic; company: string }
/** The form itself. `given` is what the page that opened it already knows. */
export function ContactForm({ given, onStep }: { given: Asked; onStep?: (part: number) => void }) {
  const [seen, see] = useState(given), [topic, setTopic] = useState(given.topic), [company, setCompany] = useState(given.company), [state, setState] = useState<'idle' | 'busy' | 'sent' | 'failed'>('idle')
  const done = useRef<HTMLDivElement>(null), [, label, hint, need] = TOPICS.find(([k]) => k === topic)!
  if (seen !== given) { see(given); setTopic(given.topic); setCompany(given.company); setState('idle') }
  useEffect(() => { if (state === 'sent') done.current?.focus() }, [state])
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (state === 'busy') return; const data = new FormData(e.currentTarget); setState('busy')
    try { const r = await fetch(SITE.form.url, { method: 'POST', body: data, headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) }), a = await r.json() as { success?: boolean }; setState(r.ok && a.success ? 'sent' : 'failed') } catch { setState('failed') }
  }
  // How much of the form is filled in, from 0 to 1, and 2 once it is sent.
  const form = useRef<HTMLFormElement>(null), count = () => { const all = [...form.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('.line') ?? []]; onStep?.(all.filter((f) => f.value.trim() && f.validity.valid).length / Math.max(1, all.length)) }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- counting reads the page, not the state
  useEffect(() => { if (state === 'sent') onStep?.(2); else count() }, [state, topic, company])
  if (state === 'sent') return <div ref={done} tabIndex={-1} role="status" className="outline-none flex flex-col justify-center items-start min-h-64"><p className="poster text-[clamp(2.6rem,5vw,4.4rem)] leading-[.95]">Message sent</p><p className="text-lg mt-4 max-w-[34ch]">Thank you. We will reply to the email address you gave.</p><button type="button" className="btn mt-8 rounded-full!" onClick={() => { setCompany(''); setState('idle') }}>Send another</button></div>
  return <form ref={form} action={SITE.form.url} method="POST" onSubmit={send} onInput={count} className="grid sm:grid-cols-2 gap-x-8 gap-y-7">
    <input type="hidden" name="access_key" value={SITE.form.key} /><input type="hidden" name="subject" value={`${SITE.name}: ${label}${company && need ? `, ${company}` : ''}`} /><input type="hidden" name="from_name" value={SITE.name} />
    <input type="checkbox" name="botcheck" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    <fieldset className="sm:col-span-2"><legend className="sr-only">What is it about?</legend><div className="grid grid-cols-2 xl:grid-cols-4 gap-2">{TOPICS.map(([k, l, , , d]) => <label key={k} className="relative cursor-pointer"><input type="radio" name="topic" value={l} checked={topic === k} onChange={() => setTopic(k)} className="peer absolute inset-0 opacity-0 cursor-pointer" /><span className="h-full min-h-24 p-3.5 flex flex-col justify-between gap-3 rounded-[18px] bg-[#170f3d]/8 font-semibold leading-tight transition-colors hover:bg-[#170f3d]/14 peer-checked:bg-[#170f3d] peer-checked:text-[#fff7e6] peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-[#170f3d]"><Drawing d={d} />{l}</span></label>)}</div></fieldset>
    <label className="text-sm font-semibold">Name<input className="line" type="text" name="name" required maxLength={100} autoComplete="name" /></label>
    <label className="text-sm font-semibold">Email<input className="line" type="email" name="email" required maxLength={150} autoComplete="email" /></label>
    {need && <label className="text-sm font-semibold sm:col-span-2">{need}<input className="line" type="text" name="company" required maxLength={120} value={company} onChange={(e) => setCompany(e.target.value)} /></label>}
    <label className="text-sm font-semibold sm:col-span-2">Message<textarea className="line" name="message" required maxLength={4000} rows={3} placeholder={hint} /></label>
    <div className="sm:col-span-2 flex flex-wrap items-center gap-x-6 gap-y-3"><button type="submit" disabled={state === 'busy'} className="inline-flex items-center justify-center gap-3 min-h-14 px-8 max-sm:w-full rounded-full bg-[#170f3d] text-[#fff7e6] text-lg font-semibold hover:bg-[#4a42d0] disabled:opacity-60 transition-colors">{state === 'busy' ? 'Sending' : <>Send <Arrow /></>}</button>
      <p className="text-sm flex-1 min-w-[15rem]" role="status">{state === 'failed' ? <strong>{SHARED ? 'This preview cannot send messages. The form works on the site itself.' : 'That did not send. Check your connection and try again. Your message is still here.'}</strong> : <>We use your details only to reply. <Link className="link" to="/privacy">Privacy</Link></>}</p></div>
  </form>
}
const RIDGE = [[70, 268], [128, 214], [178, 176], [226, 122], [262, 92], [300, 44]]
/** A flag that climbs the mountain as the form fills in, and stands on top once it is sent. */
function Climb({ part }: { part: number }) {
  const t = part > 1 ? 5 : part * 4.4, i = Math.min(4, Math.floor(t)), [a, b] = [RIDGE[i], RIDGE[i + 1]], x = a[0] + (b[0] - a[0]) * (t - i), y = a[1] + (b[1] - a[1]) * (t - i)
  return <svg viewBox="0 0 560 300" className="w-full block overflow-visible" aria-hidden="true"><circle cx="392" cy="150" r="128" fill="#ffe3a1" />
    <path d="M-60 300 20 196l40 34 62-96 70 110 60-60 90 116Z" fill="#d81e5b" /><path d="M330 300l66-96 42 40 56-84 90 140Z" fill="#d81e5b" />
    <path d="M36 300 70 268 128 214 178 176 226 122 262 92 300 44 344 104 372 122 424 206 470 236 516 300Z" fill="#4a42d0" /><path d="M300 44 344 104 372 122 424 206 470 236 516 300H330l24-62-42-54 22-58Z" fill="#372fa8" /><path d="M300 44 262 92l22 14 12-10 18 18 14-14 16 4Z" fill="#fff7e6" />
    <g className="climber" style={{ transform: `translate(${x}px,${y}px)` }}><path d="M0 0V-46" stroke="#170f3d" strokeWidth="4" strokeLinecap="round" /><path d="M1-45 34-34 1-22Z" fill={part > 1 ? '#fff7e6' : '#d81e5b'} stroke="#170f3d" strokeWidth="3" strokeLinejoin="round" /></g></svg>
}
export function Contact() {
  const [given, give] = useState<Asked>({ topic: 'deep', company: '' }), [part, setPart] = useState(0)
  useEffect(() => { const open = (e: Event) => { give({ ...(e as CustomEvent<Asked>).detail }); requestAnimationFrame(() => { const box = document.getElementById('contact'); box?.scrollIntoView(); box?.querySelector<HTMLElement>('[name=name]')?.focus({ preventScroll: true }) }) }; addEventListener('ask', open); return () => removeEventListener('ask', open) }, [])
  return <section id="contact" aria-labelledby="contact-title" className="wrap relative scroll-mt-20 pt-16 sm:pt-24 no-print">
    <div className="on-colour relative overflow-hidden rounded-[36px] bg-[#ffb21f] text-[#170f3d] grid lg:grid-cols-[1fr_1.3fr]">
      <div className="flex flex-col justify-between p-8 pb-0 lg:p-12 lg:pr-0 lg:pb-0"><div><h2 id="contact-title" className="h-sec max-w-[9ch]">Tell us what you need</h2>
        <p className="text-lg mt-5 max-w-[34ch]">Ask about any Indian company, have your own business looked at, or tell us what to build next.</p></div>
        <div className="hidden lg:block mt-12 -ml-12"><Climb part={part} /></div></div>
      <div className="relative p-8 lg:p-12"><ContactForm given={given} onStep={setPart} /></div>
    </div>
  </section>
}
