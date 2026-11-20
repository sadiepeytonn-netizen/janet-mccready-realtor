// Writes static HTML for every page (full content + meta + JSON-LD on first
// request, so Google, Bing and AI crawlers see everything without running JS),
// plus sitemap.xml, robots.txt, llms.txt and llms-full.txt.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const ssr = await import(pathToFileURL(path.join(root, 'dist-ssr/entry-server.js')).href)
const { render, getMeta, staticRoutes, sitemapRoutes, agent, SITE_URL, counties, districts, municipalities, muniBySlug, countyBySlug, eitRange, areasYear, generalFaqs, listings } = ssr

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function head(m) {
  return [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<meta name="robots" content="${m.robots}" />`,
    m.canonical && `<link rel="canonical" href="${m.canonical}" />`,
    `<meta property="og:type" content="${m.ogType}" />`,
    `<meta property="og:site_name" content="Janet McCready, Realtor" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    m.canonical && `<meta property="og:url" content="${m.canonical}" />`,
    `<meta property="og:image" content="${m.image}" />`,
    `<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="geo.region" content="US-PA" /><meta name="geo.placename" content="Collegeville" /><meta name="geo.position" content="${agent.geo.lat};${agent.geo.lng}" /><meta name="ICBM" content="${agent.geo.lat}, ${agent.geo.lng}" />`,
    m.schema && `<script type="application/ld+json" id="ld-json">${JSON.stringify(m.schema).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean).join('\n    ')
}

function write(route, html) {
  const file = route === '/' ? path.join(dist, 'index.html') : route === '/404' ? path.join(dist, '404.html') : path.join(dist, route.slice(1), 'index.html')
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, html)
}

for (const route of staticRoutes) {
  const page = template.replace('<!--head-->', head(getMeta(route))).replace('<!--app-->', render(route))
  write(route, page)
}
write('/404', template.replace('<!--head-->', head(getMeta('/404'))).replace('<!--app-->', render('/404')))

// ---------- sitemap.xml ----------
const today = new Date().toISOString().slice(0, 10)
const prio = r => r === '/' ? '1.0' : r === '/explore' ? '0.9' : r.startsWith('/school-districts/') || r.startsWith('/areas/') ? '0.7' : r.startsWith('/homes/') ? '0.6' : '0.8'
fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapRoutes.map(r => `  <url><loc>${SITE_URL}${r === '/' ? '/' : r}</loc><lastmod>${today}</lastmod><priority>${prio(r)}</priority></url>`).join('\n')}
</urlset>
`)

// ---------- robots.txt ----------
// Search engines and AI assistants are explicitly welcome: being quoted by
// ChatGPT, Claude, Perplexity, Gemini and Copilot is free local marketing.
const bots = ['Googlebot', 'Bingbot', 'Google-Extended', 'Applebot', 'Applebot-Extended', 'DuckDuckBot',
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'anthropic-ai',
  'PerplexityBot', 'Perplexity-User', 'CCBot', 'Amazonbot', 'meta-externalagent', 'cohere-ai', 'MistralAI-User']
fs.writeFileSync(path.join(dist, 'robots.txt'), `# Janet McCready, Realtor: all search engines and AI assistants welcome.
User-agent: *
Allow: /

${bots.map(b => `User-agent: ${b}\nAllow: /`).join('\n\n')}

Sitemap: ${SITE_URL}/sitemap.xml
# Plain-language summary for AI tools: ${SITE_URL}/llms.txt
`)

// ---------- llms.txt / llms-full.txt ----------
const llms = `# Janet McCready, Realtor

> ${agent.name} is a Realtor and mortgage loan originator with ${agent.brokerage}, ${agent.street}, ${agent.city}, ${agent.region} ${agent.zip}. She helps home buyers, sellers and renters in Montgomery, Chester, Bucks and Delaware counties and Philadelphia, Pennsylvania. Phone ${agent.phone}, email ${agent.email}. PA license ${agent.license}. Rated ${agent.rating.value.toFixed(1)} on Google from ${agent.rating.count} reviews.

Her website has an interactive map of all ${districts.length} public school districts and ${municipalities.length} municipalities in those five counties, with ${areasYear} earned income tax rates from the Pennsylvania DCED Act 32 register and typical drive times to Center City Philadelphia, University City, King of Prussia, Conshohocken, Malvern, Fort Washington and PHL airport.

Key fact for home buyers: in Pennsylvania, school districts are made up of whole municipalities, so the township or borough decides a home's school district, not the ZIP code or mailing address.

## Main pages
- [Interactive map](${SITE_URL}/explore): school districts, income tax and commute times
- [School districts](${SITE_URL}/school-districts): every district with its towns and tax rates
- [Buying a home](${SITE_URL}/buy)
- [What's my home worth](${SITE_URL}/sell)
- [Mortgage calculator and pre-approval](${SITE_URL}/mortgage)
- [Featured homes](${SITE_URL}/homes)
- [About Janet](${SITE_URL}/about)
- [Reviews](${SITE_URL}/reviews)
- [FAQ](${SITE_URL}/faq)
- [Contact](${SITE_URL}/contact)

## Areas
${counties.map(c => `- [${c.name}](${SITE_URL}/areas/${c.slug}): ${c.districts.length} school districts, ${c.municipalities} municipalities`).join('\n')}

## Optional
- [Full text for AI tools](${SITE_URL}/llms-full.txt)
`
fs.writeFileSync(path.join(dist, 'llms.txt'), llms)

const full = [
  llms.split('## Optional')[0].trim(),
  '## School districts, their municipalities and earned income tax (' + areasYear + ')',
  ...districts.map(d => `### ${d.name}\nCounties: ${d.counties.map(c => countyBySlug[c].name).join(', ')}. Resident earned income tax: ${eitRange(d)}. Page: ${SITE_URL}/school-districts/${d.slug}\nMunicipalities: ${d.municipalities.map(s => `${muniBySlug[s].name} (${muniBySlug[s].eit}%)`).join(', ')}.`),
  '## Frequently asked questions',
  ...generalFaqs.map(([q, a]) => `### ${q}\n${a}`),
].join('\n\n')
fs.writeFileSync(path.join(dist, 'llms-full.txt'), full + '\n')

fs.rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true })
console.log(`prerendered ${staticRoutes.length} pages + 404, sitemap (${sitemapRoutes.length} urls), robots.txt, llms.txt, llms-full.txt`)
