# Janet McCready, Realtor — website

React 18 + Vite + MapLibre, prerendered to static HTML for Google and AI search (same setup as Vigilant Septic).

## Run / build
```bash
npm install
npm run data     # one time: downloads map boundaries + drive times into public/data/region.json
npm run dev      # http://localhost:5173
npm run build    # /dist: static HTML for all 85 pages + sitemap.xml, robots.txt, llms.txt, llms-full.txt
```

## Deploy (Vercel)
Push this folder to GitHub, then go to Vercel → New Project → import the repo. Vercel detects Vite automatically (build `npm run build`, output `dist`).
If `public/data/region.json` isn't committed, the build downloads it automatically. It's faster and more reliable to run `npm run data` once locally and commit the file.

## Before launch: things only Janet can supply
All of these live in `src/data/business.js` unless noted.
- [ ] **Domain**: set `SITE_URL` (used for the canonical links, sitemap and structured data).
- [ ] **NMLS ID and lender name** (`nmls`, `lender`). Until both are set, the mortgage page shows a yellow "details pending" notice and the NMLS disclosure stays hidden.
- [ ] **Facebook and LinkedIn URLs**.
- [ ] **Real listings**: replace the three sample entries in `src/data/listings.js`. Samples show a "Sample listing" tag, are `noindex`, and stay out of the sitemap.
- [ ] **About page bio** (`src/pages/Info.jsx`, marked TODO) and a **high-res headshot** at `public/images/janet-mccready.webp` (the current one is cropped from her old site).
- [ ] **Full Google reviews** with her clients' OK (`src/data/content.js`). Only the three short Google snippets are there now.
- [ ] **Forms**: everything posts to janetmccready.realtor@gmail.com through FormSubmit. The first submission after launch sends an "Activate form" email; click it once.

## Connecting MLS listings (IDX)
Live MLS search needs an IDX feed approved by her broker and Bright MLS, usually through a vendor (Showcase IDX, iHomefinder, IDX Broker and others, roughly $50–100/month). Once the feed is live, either:
1. set `idxSearchUrl` in `business.js`, which turns on the "Search every home on the MLS" and "Search homes for sale" buttons on the Homes page and the map, or
2. paste the vendor's search widget into the `idx-slot` block in `src/pages/Homes.jsx`.

Zillow has no public listings feed, and scraping it breaks their terms.

## The map
- **Boundaries**: U.S. Census Bureau TIGERweb (2026 vintage) for counties, all 239 townships and boroughs, and unified school districts.
- **Town → school district + earned income tax**: Pennsylvania DCED Act 32 register, 2026 rates (`scripts/pa-eit-rates-2026.json`, via the MIT-licensed `homebase-mcp` package). `npm run areas` rebuilds `src/data/areas.json`, which also drives the 65 school district pages and 5 county pages.
- **Drive times**: OSRM (OpenStreetMap) public demo server, typical off-peak time from each town's center to the job centers in `src/data/hubs.js`. Change hubs there and re-run `npm run data`. For heavy use, point `OSRM_URL` at a paid routing server.
- **Basemap**: OpenFreeMap (free, no key).
- **Place-name search** ("Blue Bell", "King of Prussia", "Audubon"…) maps to the right townships in `src/data/places.js`.
- **Presentation mode** (the "Present" button) goes full screen with larger type for using the map with clients on an iPad or laptop. **Compare** lines up to three towns. Every map view is a shareable link (`/explore?town=…&mode=commute`).
- Refresh the data yearly: `npm run areas && npm run data` (DCED rates update each January).

## SEO / AI search
- Every page is prerendered with a unique title and description, canonical URL, Open Graph image and JSON-LD (`RealEstateAgent`, `FAQPage`, `BreadcrumbList`, `Place`, `Service`).
- `robots.txt` explicitly welcomes Google, Bing, GPTBot/ChatGPT, ClaudeBot, PerplexityBot, Gemini, Apple and others.
- `llms.txt` + `llms-full.txt` give AI assistants a plain-language summary, including every district with its towns and tax rates.
- After launch: add the site to Google Search Console and Bing Webmaster Tools, submit `/sitemap.xml`, and put the new URL on her Google Business Profile.
