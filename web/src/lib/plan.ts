import type { Finding, Lever } from './finance.ts'
export const LEVERS: Record<Lever, { name: string; idea: string; steps: [string, string, string]; risk: string }> = {
  pricing: { name: 'Pricing', idea: 'Raise prices where customers have few alternatives, and stop loss-making discounts.', steps: ['List the products and customers sold below cost', 'Test price changes in one region or product line', 'Roll out what held volume; drop what did not'], risk: 'Customers may switch to a competitor.' },
  materials: { name: 'Materials and buying', idea: 'Re-tender the largest purchases and simplify specifications.', steps: ['Rank suppliers by spend and expiry date', 'Re-tender the ten largest contracts', 'Redesign products around shared parts'], risk: 'Cheaper supply can hurt quality or delivery.' },
  people: { name: 'Organisation', idea: 'Match staffing to demand, protecting roles that customers depend on.', steps: ['Pause non-critical hiring', 'Compare output per person by site', 'Redesign layers and shifts, with legal advice'], risk: 'Morale, know-how and labour-law exposure.' },
  overheads: { name: 'Overheads', idea: 'Cut spending that does not reach a customer.', steps: ['Require sign-off on discretionary spending', 'Close or share under-used sites and systems', 'Reset budgets from zero for the next year'], risk: 'Deep cuts can slow growth later.' },
  workingCapital: { name: 'Working capital', idea: 'Collect faster, hold less stock and agree realistic supplier terms.', steps: ['Start a 13-week cash forecast and chase overdue bills', 'Clear slow stock and reset reorder levels', 'Tie sales rewards to cash collected'], risk: 'Pressure on customers or suppliers can cost relationships.' },
  debt: { name: 'Debt', idea: 'Extend maturities and lower the interest burden before cash runs short.', steps: ['Map every loan, security and covenant', 'Open talks with the largest lenders', 'Refinance or convert part of the debt'], risk: 'Lenders may ask for equity, security or control.' },
  assets: { name: 'Asset sales', idea: 'Sell assets the core business does not need, and repay debt.', steps: ['List non-core assets with rough values', 'Appoint advisers for the two largest', 'Complete sales and repay debt'], risk: 'A rushed sale gives away value.' },
  equity: { name: 'New equity', idea: 'Bring in owners’ or investors’ money to repair the balance sheet.', steps: ['Size the gap under a downside case', 'Approach existing owners, then outside investors', 'Close the raise with agreed milestones'], risk: 'Existing owners are diluted.' },
  growth: { name: 'Revenue recovery', idea: 'Win back volume in the segments that earn the best return.', steps: ['Interview lost customers', 'Refocus sales on the most profitable segments', 'Expand only where returns are proven'], risk: 'Growth can absorb cash before it earns any.' },
  capex: { name: 'Investment', idea: 'Fund the projects with the clearest return, and stage the rest.', steps: ['Rank projects by return and timing', 'Pause those below the cost of capital', 'Release money in stages as targets are met'], risk: 'Underinvestment weakens the business over time.' },
}
export const topLevers = (fs: Finding[]): Lever[] => {
  const w = new Map<Lever, number>()
  fs.forEach((f) => f.levers.forEach((l, i) => w.set(l, (w.get(l) ?? 0) + f.severity / (i + 1))))
  return [...w].sort((a, b) => b[1] - a[1]).map(([l]) => l).slice(0, 5)
}
