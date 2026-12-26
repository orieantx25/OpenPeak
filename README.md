# Open Peak (working name)

Company health, turnaround and buyout analysis from published Indian company accounts. No server: the data is
checked on your own computer, built into a set of plain files, and uploaded.

## See it now
Open `preview.html` in a browser. It holds the whole site in one file and works offline.

To run the real site on Windows, double-click `start-site.bat`. It needs Node.js, installs the rest the first time, and opens
http://localhost:5173. Close its window to stop the site.

## Set it up once
1. Install [Node.js](https://nodejs.org) (22 or newer) and [Python](https://www.python.org) (3.11 or newer; tick "Add to PATH").
2. In this folder: `pip install -r pipeline/requirements.txt`
3. In the `web` folder: `npm ci`, then `npm run dev` to see the site while you change it.

## The pages
`/` is the landing page. The app itself starts at `/overview`. The privacy page (`/privacy`) and terms (`/terms`) are in
`web/src/pages/legal.tsx`. They were written in plain language, not by a lawyer, so have them read before you charge anyone.

## Refresh the data
1. Put the link to the new annual report in `pipeline/reports.json`.
2. Run `python pipeline/fetch.py` to download it.
3. Find the pages: `python pipeline/locate.py cache/<file>.pdf`
4. Type the figures and page numbers into `data/facts/facts.json`, in the unit the report uses.
5. Run `python pipeline/sync.py`. It looks up every figure on the page you cited, checks three totals for each year,
   tests the calculations and builds the site. It stops if anything is wrong.

A new company also needs an `industry` in its profile. Use one of the names already there, or a new one, which adds a new button.

Some reports are scanned pictures, and the hidden text in them misreads digits. List those under `"scans"` for the company in
`facts.json`. The figures the look-up cannot confirm are printed for you to compare with the page yourself.

The look-up proves the number is on that page. It cannot prove you picked the right row, so read the row label too.

## Publish
**Vercel, from GitHub.** `vercel.json` in this folder builds `web` and publishes it as one website. When you import the
repository, keep Root Directory as the top folder and choose Vite as the framework. Every push then updates the site, and the
sitemap uses the project's own address by itself. The `pipeline` folder is not deployed: run it on your computer, then push.

**Any other host.** Upload `web/dist`. On Cloudflare Pages: create a project, choose direct upload, and drop the folder in.

On other hosts, build with the live address, or search engines will not get a sitemap:

- Windows PowerShell: `$env:SITE_URL="https://your-domain.com"; npm run build` in the `web` folder
- Mac or Linux: `SITE_URL=https://your-domain.com npm run build`

Security headers and caching are already set: `vercel.json` is read by Vercel, and `_headers` by Cloudflare Pages and Netlify.
Those headers block scripts from other sites, so if you add an outside tool, add its address to both
files and update the privacy page.

Google Analytics runs only on the live site. Its ID is `analytics` in `web/src/site.ts`; leave it empty to turn it off.

The build writes one finished HTML file for every page, company and article, each with its own title, description and
structured data, plus `sitemap.xml` and `robots.txt`. After uploading, add the site in
[Google Search Console](https://search.google.com/search-console) and submit `sitemap.xml` there.

## Add an article
Put a `.md` file in `articles`. The file name becomes the address, so `ebitda.md` is served at `/articles/ebitda`. It starts like this:

    ---
    title: What is EBITDA?
    description: One sentence for search results, under 155 characters.
    date: 2026-12-23
    topic: Basics
    companies: swiggy, suzlon
    keywords: ebitda, operating profit
    ---

Topics are Basics, Reading accounts, Private equity, Turnarounds, Startups and Company stories. The build stops and
names the file if something is missing. A line such as `[[coins swiggy]]` on its own shows a live chart. The choices are
`coins`, `sales`, `margin`, `profit`, `cash`, `balance`, `score` and `outlook`, each with a company, and `field`, `race` and `states`.

## Where things are
| Folder | What it holds |
|---|---|
| `data/facts/facts.json` | Every typed figure with its page. The only data file you edit by hand |
| `data/companies` | Made by `facts.py`. Do not edit |
| `data/deals.json` | Deals and their sources |
| `data/india.json` | RBI benchmark figures and government startup counts, typed from the linked pages |
| `articles` | The articles, one Markdown file each |
| `web/src/lib` | All calculations, with tests |
| `web/src/lib/pdf.ts` | Finds the accounts in an annual report PDF. Runs in the visitor's browser, using Mozilla's pdf.js (Apache 2.0 licence) |
| `web/src/lib/fit.ts` | The buyout-fit score and its limits |
| `web/src/site.ts` | The product name and contact link. Also change it in `web/index.html` and `web/public/site.webmanifest` |

## Before the code is made public
The plan is that the app is open while the checked data and model stay private. Keep `data/` and `cache/` out of the public
repository, and add a licence file. Without one, nobody else may legally use the code. Note that the built site
contains the data, as any website does.

## Being found in search

- Titles, descriptions and the facts search engines read are in `web/src/lib/seo.ts`. A title starts with the words people type.
- Questions and steps under each tool are in `web/src/guides.tsx`. Answers about a company are written from its figures, so they update with the data.
- Industry pages, the side-by-side comparisons and the list of InfraNova Labs products are in `web/src/topics.ts`. Add a pair to `PAIRS` only when the two companies really compete.
- What to do outside this code: `docs/get-found.md`.
