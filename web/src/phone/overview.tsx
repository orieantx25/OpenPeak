import { useState } from 'react'
import { Link } from 'react-router-dom'
import { metas } from 'virtual:articles'
import { Poster, States, type Art } from '../art.tsx'
import { summary, takeaways } from '../company-parts.tsx'
import { byId, companies, RBI, STARTUP_INDIA, startups } from '../data.ts'
import { word } from '../ui.tsx'
import { Clearing, Climbers, CoinSwipe, Ridgeline } from './crowd.tsx'
import { Cards, Part, PickCompany, useCrowd } from './kit.tsx'
import { Read } from './reads.tsx'

const TINT = ['bg-night text-onnight', 'bg-rani text-white', 'bg-neel text-white']
const GO: [string, string, string, string, Art][] = [['/turnaround', 'Can it be fixed?', 'Move prices, costs and debt, and watch five years change.', 'bg-neel text-white', 'valley'], ['/buyout', 'Would a buyout pay?', 'Set the price, the loan and the sale. See the return.', 'bg-sun text-onsun', 'slabs'], ['/outlook', 'What happens next?', 'Two-year outlooks built from real Indian ups and downs.', 'bg-rani text-white', 'paths']]
export function PhoneOverview() {
  const range = useCrowd(), race = useCrowd(), field = useCrowd(), [id, setId] = useState('swiggy'), c = byId(id) ?? companies[0], growth = Math.round((STARTUP_INDIA.recognised / STARTUP_INDIA.before - 1) * 100)
  const all = companies.map(summary), winners = all.filter((x) => (x.d.growth ?? -1) > RBI.salesGrowth.all && (x.d.ebitdaMargin ?? -1) > 0).length
  return <>
    <section className="on-colour relative overflow-hidden rounded-b-[32px] px-5 pb-5 pt-[calc(80px+env(safe-area-inset-top))]" style={{ background: 'var(--sky)', color: 'var(--on-sky)' }}><div className="absolute rounded-full size-72 -right-20 top-24" style={{ background: 'var(--disc)' }} aria-hidden="true" />
      <div className="relative"><h1 className="text-[clamp(2.1rem,10vw,2.8rem)] leading-[.96]">Which Indian businesses stand tall?</h1><p className="mt-3 leading-snug">Swipe along the range. Taller is healthier, wider has more sales, and snow marks a strong score.</p>
        <div className="mt-4 [&_.opener]:min-h-13">{range.picker}</div><div className="mt-1"><Ridgeline key={range.on} list={range.list} /></div></div></section>
    <Part title="What the accounts say"><Cards label="Findings">{takeaways().map((t, i) => <div key={t.n} className={`on-colour rounded-[28px] p-6 min-h-80 flex flex-col ${TINT[i]}`}><p className={`poster leading-[.8] text-sun ${t.n.length > 5 ? 'text-[4.6rem]' : 'text-[6.4rem]'}`}>{t.n}</p><p className="text-xl leading-snug mt-auto pt-8">{t.t}</p>{t.id && <Link className="link font-semibold inline-flex items-center min-h-11 mt-2" to={`/companies/${t.id}`}>See why</Link>}</div>)}</Cards></Part>
    <Part title="Follow ₹100 from the customer’s pocket"><PickCompany c={c} pick={setId} /></Part><div className="mt-5"><CoinSwipe c={c} /></div>
    <Part title="Everyone starts at ₹100. See who pulls away.">{race.picker}<div className="mt-7"><Climbers key={race.on} list={race.list} /></div></Part>
    <Part title={`${word(winners)} of ${all.length} are growing faster than average and making an operating profit`}>{field.picker}<div className="mt-7"><Clearing key={field.on} list={field.list} /></div></Part>
    <Part title="Try it yourself"><div className="grid gap-3">{GO.map(([to, t, p, k, art]) => <Link key={to} to={to} className={`press on-colour relative overflow-hidden rounded-[28px] p-6 min-h-60 ${k}`}><Poster kind={art} className="absolute bottom-0 right-0 h-32 w-[46%]" /><h3 className="relative text-[2.1rem] max-w-[9ch]">{t}</h3><p className="relative mt-3 max-w-[9.5rem] leading-snug">{p}</p></Link>)}</div></Part>
    <Part title={`India recognised ${STARTUP_INDIA.recognised.toLocaleString('en-IN')} startups in ${STARTUP_INDIA.year}, ${growth}% more than the year before`} lead={<>Here is where they are. {word(startups.length)} startups on this site have open books. <Link className="link" to="/startups">Meet them</Link></>}><States /></Part>
    {metas.length > 0 && <Part title="Learn to read a business"><ul>{metas.filter((m, i) => metas.findIndex((x) => x.topic === m.topic) === i).slice(0, 4).map((m) => <Read key={m.slug} a={m} />)}</ul><Link className="btn rounded-full! mt-6" to="/articles">All {metas.length} articles</Link></Part>}
  </>
}
