import type { ReactNode } from 'react'
import { brief, startups } from './data.ts'
import { COVER_WORD } from './fit-view.tsx'
import { deriveAll, get, health, type Derived } from './lib/finance.ts'
import type { Company } from './lib/types.ts'
import { cr, fmt } from './ui.tsx'

/** What a tool page says under the tool: three steps, common questions, and the articles that explain it. */
export interface Guide { title: string; steps: [string, string][]; asked: [string, ReactNode][]; reads: string[] }
export const GUIDES: Record<string, Guide> = {
  '/buyout': {
    title: 'How the buyout calculator works',
    steps: [['Set the price', 'Choose a company, a price as a multiple of its operating profit (EBITDA), and how much of it is borrowed.'], ['Improve the business', 'Set sales growth, margin gains and spending on equipment. All spare cash repays the loan.'], ['Sell it', 'Choose the sale price and the year. You see the yearly return, the money multiple and where the gain came from.']],
    asked: [
      ['What is an LBO calculator?', 'LBO is short for leveraged buyout: buying a company mostly with borrowed money, which the company’s own cash then repays. The calculator works out what the buyer earns on the money they put in. This one starts from real Indian accounts in rupees, not made-up figures.'],
      ['What is a good IRR in private equity?', 'IRR is the yearly return. Many buyout funds aim for something like 20% to 25% a year before fees, but that is an aim, not a promise. A result here depends entirely on the price, growth and sale you assume.'],
      ['What is the difference between IRR and MOIC?', 'MOIC is how many times the money came back. IRR also counts how long it took. Twice your money in three years is about 26% a year. Twice in seven years is about 10%.'],
      ['How much debt can a company carry?', `It depends on how steady its profit is. The buyout-fit score on this page counts loans as safe when operating profit after depreciation covers the interest ${COVER_WORD}. Lenders set their own limits.`],
      ['Can I use it for my own company?', 'Yes. Read in your annual report or fill in the sheet on the “Your company” page, and your business appears in the list. The file stays in your browser.'],
    ], reads: ['leveraged-buyout-explained-india', 'irr-vs-moic', 'rbi-acquisition-finance-rules-2026'],
  },
  '/turnaround': {
    title: 'How the turnaround simulator works',
    steps: [['Pick a company', 'It starts from the latest audited accounts: sales, costs, debt and cash. You can also use your own company.'], ['Move the controls', 'Change prices, volume, costs, debt, new equity, asset sales and how fast customers pay.'], ['Compare with doing nothing', 'Five years of profit, debt, interest cover and cash are drawn beside the path with no action.']],
    asked: [
      ['What is a business turnaround?', 'It is the work of bringing a loss-making or over-indebted company back to health. It usually means stopping the cash drain first, then fixing prices and costs, then repairing the balance sheet.'],
      ['Which fix usually matters most?', 'Price, because a rise reaches profit with no extra cost, as long as customers stay. Cost savings come next. For a company crushed by interest, neither is enough until the debt is cut or turned into shares.'],
      ['What does break-even revenue mean?', 'The sales a company needs before it stops losing money. If it is far above the sales you expect, savings alone will not close the gap.'],
      ['Is this a forecast?', 'No. The sums are fixed and shown on the page, but the assumptions are yours. It shows what would have to be true for a plan to work.'],
    ], reads: ['business-turnaround-strategy', 'suzlon-turnaround-story', 'debt-to-equity-swap'],
  },
  '/startups': {
    title: 'How to read a startup’s accounts',
    steps: [['Check each sale', 'Operating profit from every ₹100 of sales shows if growth brings the company closer to profit or further from it.'], ['Check the cash', 'Cash and short-term investments, divided by the cash used in a year, give the runway.'], ['Check the direction', 'One year says little. Compare three or four years and see which way both numbers move.']],
    asked: [
      ['How is startup runway calculated?', 'Divide the cash a company holds by the cash it uses each month. A startup with ₹120 crore that uses ₹10 crore a month has twelve months. Here we count short-term investments as cash, and cash used after investment as the burn.'],
      ['Which listed Indian startups are profitable?', `In the latest accounts on this site, ${startups.filter((c) => (get(c.years.at(-1), 'netProfit') ?? -1) > 0).length} of ${startups.length} report a net profit. They include ${top(3)}. A profit can also come from interest on cash or a one-off gain, so open the company’s page to see its source.`],
      ['Why is Zepto, Zerodha or another private startup not here?', 'Private companies do not publish free audited accounts. They file them with the Ministry of Corporate Affairs, which charges for each copy. A startup joins this list once its accounts are public.'],
      ['Is burning cash always bad?', 'No. A company can spend ahead of its sales on purpose. It becomes a danger when the loss on each sale is not shrinking and the money runs out before the next funding round.'],
    ], reads: ['startup-runway-and-burn-rate', 'startup-path-to-profitability-india', 'fresh-issue-vs-offer-for-sale-ipo'],
  },
  '/outlook': {
    title: 'How to use the two-year outlook',
    steps: [['Look at the spread', 'A wide band means similar companies have surprised people often. The middle line is not a promise.'], ['Look at the interest line', 'The number out of 100 is how many futures leave enough operating profit to pay the interest.'], ['Then ask what would change it', 'Open the turnaround simulator and test a price rise, a cost saving or less debt.']],
    asked: [
      ['Does it predict share prices?', 'No. It looks only at sales, operating profit and interest. It says nothing about what a share is worth or what it will do.'],
      ['What is interest cover?', 'Operating profit after depreciation, divided by the interest bill. Below 1, the business does not earn enough to pay its lenders and has to use savings, new loans or new shareholders’ money.'],
      ['How accurate is it?', 'The test results are on this page, misses included. It was checked on two past years only, so treat every range as a guide.'],
      ['Does it use AI?', 'No. It replays real surprises from Indian companies with simple, published sums, so anyone can check it.'],
    ], reads: ['interest-coverage-ratio', 'signs-a-company-is-in-financial-trouble', 'debt-to-equity-and-net-debt-to-ebitda'],
  },
  '/deals': {
    title: 'How to read a deal',
    steps: [['Who gets the money?', 'In a new share issue the company does. In a stake sale the old owner does, and the company gets nothing.'], ['What was really paid?', 'A headline can leave out debt taken over, or payments due later. Follow the link to the source.'], ['What changed after?', 'Open the company’s page and compare its sales, margin and debt before and after.']],
    asked: [
      ['What is the difference between a buyout and an acquisition?', 'In a buyout, an investor takes control of a company, often with borrowed money, and plans to sell it later. In an acquisition, another company buys it to keep.'],
      ['How do private equity firms exit in India?', 'They sell shares in a stock market listing, sell blocks of shares after it, sell to another company, or sell to another fund.'],
      ['Is this every deal in India?', 'No. It covers deals involving the companies on this site, each linked to where it was published.'],
    ], reads: ['private-equity-exit-routes-india', 'what-is-private-equity-in-india', 'crompton-private-equity-buyout-story'],
  },
  '/your-company': {
    title: 'A financial health check for your own business',
    steps: [['Choose your report', 'An annual report PDF works for most companies. For a private business, type the figures into the sheet.'], ['Check what was read', 'Every figure shows the page it came from. Correct anything that looks wrong before you go on.'], ['Get the full picture', 'You see a health score, warning signs, where each ₹100 goes, a two-year outlook, and you can test a turnaround or a buyout.']],
    asked: [
      ['Is it really free?', 'Yes. There is no account to create and nothing to pay.'],
      ['Is my annual report uploaded?', 'No. It is read inside your browser by fixed rules, with no AI service. It is gone when you close the tab.'],
      ['Which figures do I need?', 'The profit and loss statement, the balance sheet and the cash flow statement. Two years give a score. Four years also give the outlook.'],
      ['Can I use it for a private limited company?', 'Yes. Use the sheet if your accounts are not in an annual report. Enter figures in ₹ crore: ₹50 lakh is 0.5.'],
      ['Can I use it for a bank or a lender?', 'No. Debt is a lender’s raw material, so these measures would misread it.'],
    ], reads: ['how-to-read-an-annual-report-india', 'signs-a-company-is-in-financial-trouble', '13-week-cash-flow-forecast'],
  },
}
function top(n: number) { return [...startups].map((c) => ({ c, v: get(c.years.at(-1), 'netProfit') ?? 0 })).sort((a, b) => b.v - a.v).slice(0, n).map((x) => brief(x.c)).join(', ').replace(/, ([^,]*)$/, ' and $1') }
/** The tool that lets a reader try what an article explains. */
export const toolFor = (slug: string) => Object.keys(GUIDES).find((k) => GUIDES[k].reads.includes(slug))

/** Direct answers about one company, written from its own figures. */
export function askedAbout(c: Company, ds: Derived[] = deriveAll(c)): [string, string][] {
  const d = ds.at(-1)!, n = brief(c), out: [string, string][] = [], h = health(ds), first = ds[0]
  if (d.revenue !== null) out.push([`What was ${n}’s revenue in ${d.fy}?`, `${cr(d.revenue)}${d.growth === null ? '' : `, ${d.growth >= 0 ? 'up' : 'down'} ${fmt(Math.abs(d.growth), '%')} on the year before`}. ${first.revenue !== null && ds.length > 2 ? `It was ${cr(first.revenue)} in ${first.fy}. ` : ''}This is revenue from operations, without other income.`])
  if (d.netProfit !== null) out.push([`Is ${n} profitable?`, `${d.netProfit > 0 ? `Yes, it made a net profit of ${cr(d.netProfit)}` : `No, it made a net loss of ${cr(-d.netProfit)}`} in ${d.fy}.${d.ebitda === null ? '' : d.ebitda >= 0 ? ` Its operations earned ${cr(d.ebitda)} before interest, tax and depreciation (EBITDA)${d.ebitdaMargin === null ? '' : `, or ₹${fmt(d.ebitdaMargin)} from every ₹100 of sales`}.` : ` Its operations lost ${cr(-d.ebitda)} before interest, tax and depreciation (EBITDA).`}${d.oneOff ? ` One-off items ${d.oneOff > 0 ? 'added' : 'took away'} ${cr(Math.abs(d.oneOff))}.` : ''}`])
  if (d.debt !== null && d.netDebt !== null) out.push([`How much debt does ${n} have?`, `${d.debt < 1 ? 'Almost none' : `${cr(d.debt)}, counting leases,`} at the end of ${d.fy}. ${d.netDebt <= 0 ? `It held ${cr(-d.netDebt)} more in cash and short-term investments than it owed.` : `After its cash and short-term investments, that leaves ${cr(d.netDebt)}.`}${d.interestCover === null ? '' : d.interestCover < 0 ? ' It had no operating profit after depreciation to pay interest from.' : d.interestCover > 50 ? ' Interest is a tiny part of its profit.' : ` Operating profit after depreciation covered the interest ${fmt(d.interestCover)} times.`}`])
  if (d.runway !== null && d.ebitda !== null && d.ebitda < 0) out.push([`How long will ${n}’s cash last?`, `About ${Math.round(d.runway)} months from the end of ${d.fy}, if it kept using cash at that year’s pace. New funding, longer deposits or smaller losses would change this.`])
  if (h.score !== null) out.push([`Is ${n} financially healthy?`, `It scores ${h.score} out of 100 on our health score, which we read as ${h.band.toLowerCase()}. The score adds up growth, profit, interest cover, debt and cash. It is not a view on its shares.`])
  return out
}
