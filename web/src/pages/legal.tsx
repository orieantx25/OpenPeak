import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CHOICE } from '../analytics.ts'
import { AskLink } from '../contact.tsx'
import { SITE } from '../site.ts'
import { PageHead, useStored } from '../ui.tsx'
const Text = ({ parts }: { parts: [string, ReactNode][] }) => <div className="wrap py-10 sm:py-20"><div className="max-w-[66ch] grid gap-10 text-lg">{parts.map(([h, p]) => <section key={h}><h2 className="text-3xl mb-3">{h}</h2>{p}</section>)}<p className="text-base text-muted">Last changed on 26 December 2026.</p></div></div>
const Us = () => <AskLink topic="other">{SITE.owner}</AskLink>
/** Lets a visitor stop being counted. It takes effect at once and is remembered. */
function Count() {
  const [count, set] = useStored<'on' | 'off'>(CHOICE, 'on'), on = count === 'on'
  return <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3"><button type="button" className="btn" onClick={() => { Object.assign(window, { [`ga-disable-${SITE.analytics}`]: on }); set(on ? 'off' : 'on') }}>{on ? 'Stop counting my visits' : 'Count my visits again'}</button><span role="status">{on ? 'Your visits are counted.' : 'Your visits are not counted in this browser.'}</span></p>
}
export const Privacy = () => <><PageHead colour="night" small title="Privacy" lead="Short version: no accounts and no adverts. We count visits with Google Analytics, and you can switch that off here." /><Text parts={[
  ['How we count visits', <><p>We use Google Analytics to see which pages people read, what kind of device they use, roughly where they are and how they found the site. It sets cookies that tell a returning visitor from a new one, and Google receives this information. Advertising features are switched off. We never send it your name, your messages or your files.</p><p className="mt-4">In the EU, the UK and nearby countries it runs without cookies. <a className="link" href="https://policies.google.com/technologies/partner-sites">How Google uses this information</a></p><Count /></>],
  ['When you write to us', <p>The contact form sends your name, email address, message and any company name you add to <a className="link" href="https://web3forms.com/privacy">Web3Forms</a>, a service that passes them on to our inbox. We use them only to reply to you and to do what you asked for. Ask us to delete them and we will.</p>],
  ['Files you upload', <p>When you use <Link className="link" to="/your-company">Analyse your own company</Link>, your file is read inside your browser tab. It is not sent to us, and it is gone when you close the tab.</p>],
  ['What stays in your browser', <p>Your browser remembers your choices: light or dark mode, the companies on your watchlist, and whether we may count your visits. Clear your browser’s site data to remove them, along with any analytics cookies.</p>],
  ['Our host', <p>Like any website, this one is delivered by a hosting company, which may keep short technical logs, such as the address of each visitor’s connection, to keep the service safe.</p>],
  ['Links to other sites', <p>Our sources open on company, government and news websites. Those sites have their own privacy rules.</p>],
  ['Questions', <p>Write to <Us /> with the form below.</p>]]} /></>
export const Terms = () => <><PageHead colour="night" small title="Terms of use" lead="Use the site to learn and explore. Check the source before you rely on a figure." /><Text parts={[
  ['For learning only', <p>Everything here is general research and education. It is not investment, legal, tax or restructuring advice. {SITE.owner} is not registered with SEBI as an investment adviser or research analyst, and nothing here is a call to buy, sell or hold any security.</p>],
  ['How accurate it is', <p>Figures are read from published reports and checked against the page they came from. Mistakes can still happen, and companies sometimes restate old figures. Each figure links to its source so you can check it.</p>],
  ['Scores, outlooks and simulators', <p>These follow fixed rules set out on the <Link className="link" to="/method">method page</Link>. They describe what could happen on stated assumptions. They are not promises about what will happen.</p>],
  ['Names and reports', <p>Company names and trademarks belong to their owners. We are not connected with, or endorsed by, the companies covered here.</p>],
  ['Our responsibility', <p>The site is free and offered as it is. As far as the law allows, we are not responsible for losses that come from relying on it.</p>],
  ['Found a mistake?', <p>Tell <Us /> the company, the year and the figure, and we will check it.</p>]]} /></>
