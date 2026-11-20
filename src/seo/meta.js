// Per-page titles, descriptions and JSON-LD. Shared by the prerenderer (static
// HTML for crawlers and AI tools) and the browser (updates <head> on navigation).
import { SITE_URL, agent } from '../data/business.js'
import { listings, listingBySlug, formatPrice } from '../data/listings.js'
import { generalFaqs } from '../data/content.js'
import { counties, districts, countyBySlug, districtBySlug, muniBySlug, eitRange, shortDistrict, areasYear } from '../lib/areas.js'

const AGENT_ID = `${SITE_URL}/#agent`
const SITE_ID = `${SITE_URL}/#website`
const OG_IMAGE = `${SITE_URL}/images/og-janet-mccready.jpg`
const ROBOTS = 'index,follow,max-image-preview:large,max-snippet:-1'

export const staticRoutes = [
  '/', '/explore', '/homes', '/school-districts', '/areas', '/buy', '/sell', '/mortgage', '/about', '/reviews', '/faq', '/contact',
  ...counties.map(c => `/areas/${c.slug}`),
  ...districts.map(d => `/school-districts/${d.slug}`),
  ...listings.map(l => `/homes/${l.slug}`),
]
// Pages listed in sitemap.xml (sample listings are excluded).
export const sitemapRoutes = staticRoutes.filter(r => !(r.startsWith('/homes/') && listingBySlug[r.slice(7)]?.sample))

const areaServed = counties.map(c => ({ '@type': c.slug === 'philadelphia' ? 'City' : 'AdministrativeArea', name: c.slug === 'philadelphia' ? 'Philadelphia, PA' : `${c.name}, PA` }))

const realEstateAgent = () => ({
  '@type': ['RealEstateAgent', 'LocalBusiness'],
  '@id': AGENT_ID,
  name: `${agent.name}, Realtor`,
  alternateName: agent.name,
  description: `${agent.name} is a Realtor and mortgage loan originator with ${agent.brokerage} in Collegeville, PA, helping buyers, sellers and renters across Montgomery, Chester, Bucks and Delaware counties and Philadelphia.`,
  url: SITE_URL + '/',
  image: [`${SITE_URL}${agent.photo}`, OG_IMAGE],
  logo: `${SITE_URL}/favicon.svg`,
  telephone: '+1-484-437-7287',
  email: agent.email,
  address: { '@type': 'PostalAddress', streetAddress: agent.street, addressLocality: agent.city, addressRegion: agent.region, postalCode: agent.zip, addressCountry: 'US' },
  geo: { '@type': 'GeoCoordinates', latitude: agent.geo.lat, longitude: agent.geo.lng },
  areaServed,
  parentOrganization: { '@type': 'RealEstateAgent', name: agent.brokerage },
  hasCredential: { '@type': 'EducationalOccupationalCredential', credentialCategory: 'Pennsylvania real estate salesperson license', identifier: agent.license },
  aggregateRating: { '@type': 'AggregateRating', ratingValue: agent.rating.value, reviewCount: agent.rating.count, bestRating: 5 },
  knowsAbout: ['Home buying', 'Home selling', 'Rentals', 'Mortgage pre-approval', 'School districts in Southeastern Pennsylvania', 'Pennsylvania earned income tax'],
  sameAs: [agent.facebook, agent.linkedin].filter(Boolean),
  priceRange: '$$',
})

const website = () => ({ '@type': 'WebSite', '@id': SITE_ID, url: SITE_URL + '/', name: `${agent.name}, Realtor`, publisher: { '@id': AGENT_ID }, inLanguage: 'en-US' })
const crumbs = list => ({ '@type': 'BreadcrumbList', itemListElement: list.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE_URL + p })) })
const faqPage = items => ({ '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })
const webPage = (p, name, description) => ({ '@type': 'WebPage', '@id': SITE_URL + p + '#page', url: SITE_URL + p, name, description, isPartOf: { '@id': SITE_ID }, about: { '@id': AGENT_ID } })

export function districtFaqs(d) {
  const munis = d.municipalities.map(s => muniBySlug[s])
  const names = munis.map(m => m.name)
  const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0]
  const short = shortDistrict(d.name)
  return [
    [`Which towns are in the ${d.name}?`, `Within Janet’s service area, the ${d.name} serves ${list}. Pennsylvania school districts follow municipal lines, so every home in these municipalities is assigned to ${short} (a few split townships are noted on the map).`],
    [`What is the earned income tax in the ${short} area?`, `The combined ${areasYear} resident earned income tax across these municipalities is ${eitRange(d)}, according to the Pennsylvania DCED Act 32 register. Property taxes are separate and depend on the assessed value of the home.`],
    [`How do I know if a house is in the ${d.name}?`, `Check the municipality the house is in, not the mailing address or ZIP code. Search the address area on Janet’s map, or ask Janet to confirm the district before you make an offer.`],
  ]
}

export function getMeta(pathname) {
  const p = pathname.replace(/\/+$/, '') || '/'
  let title, description, schema = [], robots = ROBOTS, ogType = 'website', image = OG_IMAGE

  if (p === '/') {
    title = 'Janet McCready, Realtor | Collegeville & Montgomery County Homes'
    description = 'Buy or sell in Montgomery, Chester, Bucks or Delaware County with Janet McCready, Realtor and loan officer. Compare school districts, taxes and commutes on her map.'
    schema = [realEstateAgent(), website(), webPage('/', title, description)]
  } else if (p === '/explore') {
    title = 'School District, Tax & Commute Map | Janet McCready'
    description = 'Compare 65 school districts and 239 towns in Montgomery, Chester, Bucks and Delaware counties and Philadelphia: boundaries, income tax and drive times.'
    schema = [webPage(p, title, description), crumbs([['Home', '/'], ['Explore the map', p]])]
  } else if (p === '/homes') {
    title = 'Homes for Sale in Montgomery County & Nearby | Janet McCready'
    description = 'Featured homes for sale from Janet McCready, Realtor with Realty ONE Group Restore in Collegeville, PA, plus help setting up an MLS search for new listings.'
    schema = [webPage(p, title, description), crumbs([['Home', '/'], ['Homes', p]])]
  } else if (p.startsWith('/homes/')) {
    const l = listingBySlug[p.slice(7)]
    if (!l) return notFound()
    title = `${l.street}, ${l.town}, PA ${l.zip} | ${formatPrice(l.price)} | Janet McCready`
    description = `${l.beds} bed, ${l.baths} bath, ${l.sqft.toLocaleString()} sq ft home in ${l.town}, PA. ${l.blurb}`.slice(0, 158)
    if (l.sample) robots = 'noindex,follow'
    schema = [{
      '@type': ['SingleFamilyResidence', 'Product'], name: `${l.street}, ${l.town}, PA`, description: l.blurb,
      address: { '@type': 'PostalAddress', streetAddress: l.street, addressLocality: l.town, addressRegion: 'PA', postalCode: l.zip, addressCountry: 'US' },
      geo: { '@type': 'GeoCoordinates', latitude: l.lat, longitude: l.lng },
      numberOfRooms: l.beds, floorSize: { '@type': 'QuantitativeValue', value: l.sqft, unitCode: 'FTK' },
      offers: { '@type': 'Offer', price: l.price, priceCurrency: 'USD', availability: 'https://schema.org/InStock', seller: { '@id': AGENT_ID } },
    }, crumbs([['Home', '/'], ['Homes', '/homes'], [l.street, p]])]
  } else if (p === '/school-districts') {
    title = 'School Districts in Montco, Chester, Bucks & Delco | Janet McCready'
    description = 'Every public school district in Montgomery, Chester, Bucks and Delaware counties and Philadelphia, with the towns each one serves and local earned income tax rates.'
    schema = [webPage(p, title, description), crumbs([['Home', '/'], ['School districts', p]]), {
      '@type': 'ItemList', name: 'School districts', itemListElement: districts.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: d.name, url: `${SITE_URL}/school-districts/${d.slug}` })),
    }]
  } else if (p.startsWith('/school-districts/')) {
    const d = districtBySlug[p.split('/')[2]]
    if (!d) return notFound()
    const cn = d.counties.map(c => countyBySlug[c].name).join(' & ')
    title = `${d.name} Homes, Towns & Taxes | ${cn}, PA`
    if (title.length > 65) title = `${shortDistrict(d.name)} School District: Towns, Taxes & Homes`
    const n = d.municipalities.length
    description = `Homes in the ${d.name}: the ${n} ${n === 1 ? 'town' : 'towns'} it serves, ${areasYear} income tax (${eitRange(d)}), drive times and listings with Janet McCready.`
    if (description.length > 160) description = `${shortDistrict(d.name)} schools: ${n} ${n === 1 ? 'town' : 'towns'}, ${areasYear} income tax (${eitRange(d)}), drive times and homes for sale with Janet McCready.`
    schema = [webPage(p, title, description), crumbs([['Home', '/'], ['School districts', '/school-districts'], [d.name, p]]), faqPage(districtFaqs(d)),
      { '@type': 'Place', name: d.name, containedInPlace: d.counties.map(c => ({ '@type': 'AdministrativeArea', name: countyBySlug[c].name + ', PA' })) }]
  } else if (p === '/areas') {
    title = 'Areas Served: Montco, Chester, Bucks & Delco | Janet McCready'
    description = 'Janet McCready helps buyers and sellers across Montgomery, Chester, Bucks and Delaware counties and Philadelphia. Compare counties, school districts and towns.'
    schema = [webPage(p, title, description), crumbs([['Home', '/'], ['Areas', p]])]
  } else if (p.startsWith('/areas/')) {
    const c = countyBySlug[p.split('/')[2]]
    if (!c) return notFound()
    const where = c.slug === 'philadelphia' ? 'Philadelphia' : `${c.name}, PA`
    title = `Living in ${where}: School Districts, Towns & Taxes | Janet McCready`
    if (title.length > 70) title = `${where}: School Districts, Towns & Taxes`
    description = `A guide to ${where} for home buyers: ${c.districts.length} school ${c.districts.length === 1 ? 'district' : 'districts'}, ${c.municipalities} ${c.municipalities === 1 ? 'municipality' : 'municipalities'}, earned income tax rates and commute times.`
    schema = [webPage(p, title, description), crumbs([['Home', '/'], ['Areas', '/areas'], [c.name, p]]), { '@type': 'AdministrativeArea', name: where }]
  } else if (p === '/buy') {
    title = 'Buying a Home in Montgomery County, PA | Janet McCready, Realtor'
    description = 'Buy with a Realtor who is also a loan originator. Janet McCready helps buyers compare school districts, taxes and commutes, get pre-approved and win the right house.'
    schema = [webPage(p, title, description), crumbs([['Home', '/'], ['Buy', p]]), { '@type': 'Service', name: 'Buyer representation', provider: { '@id': AGENT_ID }, areaServed }]
  } else if (p === '/sell') {
    title = 'What’s My Home Worth? Sell With Janet McCready | Collegeville, PA'
    description = 'Request a free, no-pressure home value review from Janet McCready, Realtor with Realty ONE Group Restore, based on recent sales near you.'
    schema = [webPage(p, title, description), crumbs([['Home', '/'], ['Sell', p]]), { '@type': 'Service', name: 'Home selling and listing services', provider: { '@id': AGENT_ID }, areaServed }]
  } else if (p === '/mortgage') {
    title = 'Mortgage Pre-Approval & Payment Calculator | Janet McCready'
    description = 'Estimate your monthly payment with property tax and insurance, then get pre-approved with Janet McCready, a Realtor and mortgage loan originator in Collegeville, PA.'
    schema = [webPage(p, title, description), crumbs([['Home', '/'], ['Mortgage', p]]), { '@type': 'Service', name: 'Mortgage pre-approval', provider: { '@id': AGENT_ID }, areaServed }]
  } else if (p === '/about') {
    title = 'About Janet McCready | Realtor & Loan Originator in Collegeville'
    description = 'Meet Janet McCready, a Collegeville-based Realtor and mortgage loan originator with Realty ONE Group Restore, rated 5.0 on Google by 32 clients.'
    schema = [{ '@type': 'AboutPage', url: SITE_URL + p, name: title, about: { '@id': AGENT_ID } }, { '@type': 'Person', name: agent.name, jobTitle: agent.title, worksFor: { '@type': 'RealEstateAgent', name: agent.brokerage }, image: SITE_URL + agent.photo }, crumbs([['Home', '/'], ['About', p]])]
  } else if (p === '/reviews') {
    title = 'Reviews: 5.0 Stars From 32 Clients | Janet McCready, Realtor'
    description = 'What buyers, sellers and renters say about working with Janet McCready, Realtor in Collegeville, PA. Rated 5.0 on Google.'
    schema = [webPage(p, title, description), crumbs([['Home', '/'], ['Reviews', p]])]
  } else if (p === '/faq') {
    title = 'Home Buying & Selling FAQ for the Philly Suburbs | Janet McCready'
    description = 'Answers about school district boundaries, Pennsylvania earned income tax, commute times, MLS search and working with Janet McCready.'
    schema = [faqPage(generalFaqs), crumbs([['Home', '/'], ['FAQ', p]])]
  } else if (p === '/contact') {
    title = 'Contact Janet McCready, Realtor | (484) 437-7287 | Collegeville, PA'
    description = 'Call, text or email Janet McCready at Realty ONE Group Restore, 1610 West Main Street, Suite 301, Collegeville, PA 19426.'
    schema = [{ '@type': 'ContactPage', url: SITE_URL + p, name: title, about: { '@id': AGENT_ID } }, crumbs([['Home', '/'], ['Contact', p]])]
  } else return notFound()

  // Every page carries the agent node so the @id references resolve.
  if (p !== '/') schema.unshift(realEstateAgent())
  return { title, description, canonical: SITE_URL + (p === '/' ? '/' : p), robots, ogType, image, schema: { '@context': 'https://schema.org', '@graph': schema } }
}

function notFound() {
  return { title: 'Page not found | Janet McCready, Realtor', description: 'This page could not be found.', canonical: null, robots: 'noindex,follow', schema: null, image: OG_IMAGE, ogType: 'website' }
}

