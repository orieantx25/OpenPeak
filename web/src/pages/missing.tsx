import { Link } from 'react-router-dom'
import { Arrow, PageHead } from '../ui.tsx'

export function NotFound() { return <PageHead art="range" title="This page does not exist" lead="The address may be wrong, or the company may not be covered yet."><p className="mt-8"><Link className="btn" to="/companies">See all companies <Arrow /></Link></p></PageHead> }
