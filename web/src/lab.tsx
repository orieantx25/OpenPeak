import { SITE } from './site.ts'

const LIME = '#c9ff3d', INK = '#11130f'
const BRAIN = 'M32 8.5C24.5 8.5 17.5 12 14.5 18.5C12.5 23 12 28.5 13.5 33C15 37 17.5 40 20.5 42.2C21.8 43.1 22.5 44.2 22.8 45.5C23.2 47.5 24.8 49.2 27.5 50.2C29 50.7 30.5 51 32 51C33.5 51 35 50.7 36.5 50.2C39.2 49.2 40.8 47.5 41.2 45.5C41.5 44.2 42.2 43.1 43.5 42.2C46.5 40 49 37 50.5 33C52 28.5 51.5 23 49.5 18.5C46.5 12 39.5 8.5 32 8.5Z'
const WIRES = 'M32 13H24V17H20V21H16V25H19V29H15V33H19V37H23M32 15H28V19H24V23H20V27H23V31H19V35H22M32 19H30V23H26V27H22V31H25V35H21M32 23H27V27H23V31H26V35H24M28 13V17H25V21H21V25H24M26 15H22V19H18V23H21V27H18M30 17V21H27V25H24V29H27M24 15V19H20V23H17V27H20M22 17H18V21H15V25H18V29H16M32 27H29V31H26V35H28M32 31H28V35H25M32 13H40V17H44V21H48V25H45V29H49V33H45V37H41M32 15H36V19H40V23H44V27H41V31H45V35H42M32 19H34V23H38V27H42V31H39V35H43M32 23H37V27H41V31H38V35H40M36 13V17H39V21H43V25H40M38 15H42V19H46V23H43V27H46M34 17V21H37V25H40V29H37M40 15V19H44V23H47V27H44M42 17H46V21H49V25H46V29H48M32 27H35V31H38V35H36M32 31H36V35H39'
const STEM = 'M22 44.5C26 46.2 29 47 32 47C35 47 38 46.2 42 44.5M23 46.5C27 48 29.5 48.8 32 48.8C34.5 48.8 37 48 41 46.5M24 48.5C28 50 30 50.6 32 50.6C34 50.6 36 50 40 48.5'
const DOTS = [[16,25],[20,21],[24,17],[19,29],[15,33],[23,35],[22,27],[26,23],[48,25],[44,21],[40,17],[45,29],[49,33],[41,35],[42,27],[38,23]]
/** The InfraNova Labs logo, as drawn on infranovalabs.com. */
export const LabMark = ({ size = 24, className = '' }: { size?: number; className?: string }) => <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke={LIME} className={`shrink-0 ${className}`} aria-hidden="true">
  <circle cx="32" cy="32" r="32" fill={INK} stroke="none" /><circle cx="32" cy="32" r="30.2" strokeWidth="1.6" opacity=".45" />
  <path d={BRAIN} strokeWidth="1.35" strokeLinejoin="round" opacity=".88" /><path d="M32 10.5V41.5" strokeWidth="1.1" strokeLinecap="round" opacity=".7" /><path d={WIRES} strokeWidth="1.05" strokeLinecap="square" opacity=".92" /><path d={STEM} strokeWidth="1.05" strokeLinecap="round" opacity=".78" />
  <g fill={LIME} stroke="none">{DOTS.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="1" />)}<circle cx="32" cy="33.5" r="2.4" /></g><circle cx="32" cy="33.5" r=".95" fill={INK} stroke="none" /></svg>

/** The site's name with its maker in small type underneath. */
export const Lockup = () => <span className="block leading-none">{SITE.name}<span className="block font-sans font-medium tracking-normal text-[.69rem] leading-none mt-1 opacity-75">by {SITE.owner}</span></span>
/** One quiet line saying whose product this is. */
export const LabCredit = ({ className = '' }: { className?: string }) => <a href={SITE.ownerUrl} target="_blank" rel="noopener" className={`group inline-flex items-center gap-2.5 min-h-11 ${className}`}><LabMark size={22} /><span>A product of <span className="font-semibold group-hover:underline underline-offset-4">{SITE.owner}</span></span></a>
