# Getting found in search: what to do outside the code

Nobody can guarantee first place. These steps matter most, in this order.

## 1. Put the new version live
Commit and push the project folder. Vercel builds it, with the sitemap and page addresses.

## 2. Tell Google and Bing it exists (about 15 minutes, free)
1. Open [Google Search Console](https://search.google.com/search-console) and add the site's address.
2. Prove it is yours. If you use the same Google account as Google Analytics, choose that method.
3. Under Sitemaps, enter `sitemap.xml`.
4. Under URL inspection, ask for these to be indexed: the home page, `/companies`, `/buyout`, `/startups`, `/compare/swiggy-vs-eternal`.
5. In [Bing Webmaster Tools](https://www.bing.com/webmasters), import the site from Search Console.

## 3. Link the two sites (on infranovalabs.com)
infranovalabs.com does not mention Open Peak yet. A link from it is the strongest one you control.

- Add a product page, `/products/open-peak`, and a card on the home page. Text you can use:

> **Open Peak**
> See how healthy Indian companies and startups are, read from their own audited accounts. Compare companies, test a turnaround or a buyout, or check your own business. Free to use.

- Page title: `Open Peak: financial analysis of Indian companies | InfraNova Labs`
- Link the words "financial analysis of Indian companies" to Open Peak's live address, not only "Visit".
- Add Open Peak's address to the lab's own sitemap page list and footer.

## 4. Choose the lasting address before you share it widely
Moving later loses some of what you have built. `openpeak.infranovalabs.com` costs nothing, works like Split Flow's address and puts the lab's name in every result. In Vercel: Settings, Domains, add it, then add the record it shows where infranovalabs.com's DNS is kept. If you later choose another name, redirect the old address to the new one.

## 5. Earn links from other sites
New sites rank when others link to them. Good first places: the lab's LinkedIn and Reddit posts (share one finding with its page, such as Swiggy vs Zomato), your college's finance club, Product Hunt, and writers who cover Indian startups. Do not buy links.

## What to expect
- First: your own name, "InfraNova Labs" and "Open Peak". Open Peak is also a phrase others use, so "Open Peak InfraNova" will come first.
- Next: narrow searches with little competition, such as "LBO calculator India rupees" or "Awfis vs Smartworks financials".
- Hardest: "Swiggy share" or "Reliance balance sheet", where large finance sites have years of links.

After four weeks, open Search Console, Performance. Pages seen often but rarely clicked need a better title, in `web/src/lib/seo.ts`.
