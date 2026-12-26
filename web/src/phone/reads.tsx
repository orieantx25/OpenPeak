import { Link } from 'react-router-dom'
import type { ArticleMeta } from 'virtual:articles'
import { Poster } from '../art.tsx'
import { LOOK } from '../pages/articles.tsx'

/** One article as a row: a small picture for its topic, the title, and how long it takes. */
export const Read = ({ a }: { a: ArticleMeta }) => <li><Link to={`/articles/${a.slug}`} className="press flex items-center gap-4 py-4 border-b-2 border-line"><span className={`on-colour relative overflow-hidden shrink-0 size-[84px] rounded-[20px] ${LOOK[a.topic].tile}`}><Poster kind={LOOK[a.topic].art} className="absolute bottom-0 right-0 w-[88%] h-[70%]" /></span><span className="min-w-0"><span className="block font-semibold text-[1.12rem] leading-[1.22]">{a.title}</span><span className="block text-sm text-muted mt-1.5">{a.topic} · {a.minutes} min read</span></span></Link></li>
