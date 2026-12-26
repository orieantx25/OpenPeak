/** The site's tools, in the order both menus show them: address, name, what it answers, colours, drawing. */
export const TOOLS: [to: string, name: string, what: string, tile: string, drawing: string][] = [
  ['/startups', 'Startups', 'Who lasts, and how long', 'bg-rani text-white', 'M12 3c3.500 2.400 5 5.600 5 9.500L15 16H9l-2-3.500C7 8.600 8.500 5.400 12 3ZM12 9.500v.1M10 19.500h4'],
  ['/outlook', 'Outlook', 'Two years ahead', 'bg-neel text-white', 'M4 12c6 0 8-7 16-7M4 12h16M4 12c6 0 8 7 16 7'],
  ['/turnaround', 'Turnaround', 'Fix a company', 'bg-night text-onnight outline-2 outline-line -outline-offset-2', 'M3.500 6 8 12l3 5 4-3.500L20.500 5M15.500 5h5v5'],
  ['/buyout', 'Buyout lab', 'Would it pay?', 'bg-sun text-onsun', 'M5 20v-5M12 20V10M19 20V4'],
  ['/deals', 'Deals', 'Follow the money', 'bg-card', 'M4 8h14l-4-4M20 16H6l4 4'],
  ['/your-company', 'Your company', 'Use your own report', 'bg-card', 'M7 3h7l4 4v14H7ZM14 3v4h4M12.500 17v-6M10 13.500l2.500-2.500 2.500 2.500'],
]
export const Drawing = ({ d, size = 24 }: { d: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
