import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AskLink } from '../contact.tsx'
import { SITE } from '../site.ts'
import { PageHead } from '../ui.tsx'
const Text = ({ parts }: { parts: [string, ReactNode][] }) => <div className="wrap py-16 sm:py-20"><div className="max-w-[66ch] grid gap-10 text-lg">{parts.map(([h, p]) => <section key={h}><h2 className="text-3xl mb-3">{h}</h2>{p}</section>)}<p className="text-base text-muted">Last changed on 24 December 2026.</p></div></div>
const Us = () => <AskLink topic="other">{SITE.owner}</AskLink>
export const Privacy = () => <><PageHead colour="night" small title="Privacy" lead="Short version: there are no accounts, no adverts and no tracking on this site." /><Text parts={[
  ['What we collect', <p>Nothing, unless you write to us. The site has no sign-up, sets no cookies and runs no analytics or advertising code.</p>],
  ['When you write to us', <p>The contact form sends your name, email address, message and any company name you add to <a className="link" href="https://web3forms.com/privacy">Web3Forms</a>, a service that passes them on to our inbox. We use them only to reply to you and to do what you asked for. Ask us to delete them and we will.</p>],
  ['Files you upload', <p>When you use <Link className="link" to="/your-company">Analyse your own company</Link>, your file is read inside your browser tab. It is not sent to us, and it is gone when you close the tab.</p>],
  ['What stays in your browser', <p>Your browser remembers two choices for you: light or dark mode, and the companies on your watchlist. Clear your browser’s site data to remove them.</p>],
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
