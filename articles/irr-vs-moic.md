---
title: IRR vs MOIC: how investors measure a return
description: MOIC says how many times you got your money back. IRR says how fast. Simple formulas, a lookup table and the traps to watch for.
date: 2026-12-23
topic: Private equity
keywords: IRR vs MOIC, what is MOIC, IRR meaning private equity, money multiple, internal rate of return example
---
Two investors each double their money. One takes three years and the other takes ten. MOIC says they did equally well. IRR says the first did far better. You need both numbers to judge a deal.

## The two definitions

**MOIC** stands for multiple on invested capital.

MOIC = money received ÷ money invested

Put in ₹100 crore, get back ₹300 crore, and MOIC is 3 times.

**IRR** stands for internal rate of return. It is the yearly growth rate that turns what you put in into what you got back. When there is one payment in and one payment out, the formula is short:

IRR = MOIC^(1 ÷ years) − 1

For 3 times in five years: 3^(1 ÷ 5) − 1 = 24.6% a year.

## A lookup table

| Money multiple | 3 years | 5 years | 7 years |
|---|---|---|---|
| 1.5 times | 14% | 8% | 6% |
| 2 times | 26% | 15% | 10% |
| 3 times | 44% | 25% | 17% |
| 4 times | 59% | 32% | 22% |

Read across any row and you can see what waiting costs. A deal that triples money in three years earns 44% a year. The same deal delayed to year seven earns 17%.

## Why each one can mislead

**IRR likes speed.** Sell a small investment after six months at a 20% gain and the IRR is 44%. The actual profit may be tiny.

**MOIC ignores time.** Three times your money over 15 years is less than 8% a year, about what a patient saver might get from far simpler products.

**IRR assumes the pace can be kept up.** An early payout pushes IRR up, but the investor then has to find somewhere else to earn the same rate.

**Neither shows risk.** Two deals can both promise 25%. If one relies on heavy borrowing, a poor year hurts it much more. Our [leveraged buyout example](/articles/leveraged-buyout-explained-india) shows the same company with and without debt.

## When there are several payments

Real deals have dividends, extra investment and sales in stages. MOIC still works: add up everything received and divide by everything paid. For IRR, use a spreadsheet.

1. Put each date in one column.
2. Put each amount beside it, with money paid as a negative number.
3. Use `=XIRR(amounts, dates)`.

XIRR handles uneven dates. The plain `IRR` function assumes equal gaps between payments.

## In rupees or dollars?

A foreign fund may invest in dollars and buy in rupees. If the rupee weakens by 3% a year, a 20% return in rupees becomes roughly 16.5% in dollars. When you compare published returns, check the currency first.

## Before or after fees?

A fund's **gross** return is what its investments earned. The **net** return is what investors kept after management fees and the firm's share of profit. The gap can be several points a year. Always ask which one is being quoted.

## Which should you use?

| Question | Use |
|---|---|
| How much richer did this make us? | MOIC |
| Was it a good use of our time and money? | IRR |
| Is it better than another investment? | IRR, over similar periods |
| Is a quoted IRR meaningful? | Check MOIC beside it |

Change the holding period in the [buyout lab](/buyout) and both numbers update together.

## Common questions

### What is a good IRR?

It depends on the risk, the country and the price of money at the time. A useful test is to compare it with what listed shares earned over the same years.

### Is IRR the same as CAGR?

With one payment in and one out, yes. Once there are payments in between, they differ, and CAGR no longer describes the whole investment.

## Sources

- Table and examples calculated from the formulas shown above
