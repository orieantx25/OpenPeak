import { Field } from './art.tsx'
import { Race } from './charts.tsx'
import { useGroup } from './groups.tsx'

/** Charts of many companies, each with buttons that choose which ones to look at. */
export const FieldView = () => { const g = useGroup(); return <>{g.chips}<div className="mt-6"><Field list={g.list} /></div></> }
export const RaceView = ({ first }: { first?: string }) => { const g = useGroup(first); return <>{g.chips}<div className="mt-8"><Race key={g.on} list={g.list} first={first} /></div></> }
