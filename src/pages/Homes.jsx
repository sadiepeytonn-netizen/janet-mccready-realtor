import React from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHead, ListingCard, HouseSketch, CallStrip } from '../components/Bits.jsx'
import { ContactForm } from '../components/Forms.jsx'
import { listings, listingBySlug, formatPrice } from '../data/listings.js'
import { agent } from '../data/business.js'
import { muniBySlug, districtBySlug, countyBySlug, pct, shortDistrict } from '../lib/areas.js'
import { NotFound } from './Info.jsx'

export default function Homes() {
  return (
    <>
      <PageHead crumbs={[['Home', '/'], ['Homes', '/homes']]} title="Featured homes"
        lead="Homes Janet is listing or recommending right now. Full MLS search is being connected; until then, Janet can send you every new match the day it lists." />
      <section className="section section--tight">
        <div className="container">
          {agent.idxSearchUrl
            ? <a className="btn btn--teal" href={agent.idxSearchUrl} target="_blank" rel="noopener">Search every home on the MLS</a>
            : (
              <div className="idx-slot" id="idx">
                {/* IDX: when Janet's IDX vendor is live, paste the search widget embed here
                    or set agent.idxSearchUrl in src/data/business.js. */}
                <div>
                  <h2>Get new listings the day they hit the MLS</h2>
                  <p>Tell Janet the towns, price and must-haves. She’ll set up an automatic Bright MLS search that emails you matches, including coming-soon homes.</p>
                </div>
                <a className="btn btn--teal" href="#alert">Set up my search</a>
              </div>
            )}
          <div className="listing-grid listing-grid--page">{listings.map(l => <ListingCard key={l.slug} l={l} />)}</div>
        </div>
      </section>
      <section className="section" id="alert">
        <div className="container narrow">
          <h2 className="section-title">Start a home search with Janet</h2>
          <ContactForm source="Homes page search request" defaultMessage={"Towns or school districts: \nPrice range: \nBedrooms: "} />
        </div>
      </section>
    </>
  )
}

export function ListingPage() {
  const { slug } = useParams()
  const l = listingBySlug[slug]
  if (!l) return <NotFound />
  const m = muniBySlug[l.municipality]
  return (
    <>
      <PageHead crumbs={[['Home', '/'], ['Homes', '/homes'], [l.street, `/homes/${l.slug}`]]} title={`${l.street}, ${l.town}, PA ${l.zip}`}>
        <p className="listing-head"><strong>{formatPrice(l.price)}</strong><span>{l.beds} bedrooms</span><span>{l.baths} baths</span><span>{l.sqft.toLocaleString()} sq ft</span>{l.sample && <span className="tag">Sample listing</span>}</p>
      </PageHead>
      <section className="section section--tight">
        <div className="container listing-layout">
          <div>
            <div className="listing-photos">{l.photos.length ? l.photos.map((p, i) => <img key={p} src={p} alt={`${l.street} photo ${i + 1}`} loading={i ? 'lazy' : 'eager'} />) : <HouseSketch seed={l.slug} />}</div>
            <p className="prose">{l.blurb}</p>
            <h2>Details</h2>
            <dl className="facts facts--wide">
              <div><dt>Status</dt><dd>{l.status}</dd></div>
              <div><dt>Lot</dt><dd>{l.lot}</dd></div>
              <div><dt>Year built</dt><dd>{l.year}</dd></div>
              {l.mls && <div><dt>MLS #</dt><dd>{l.mls}</dd></div>}
              {m && <div><dt>Municipality</dt><dd>{m.name}, {countyBySlug[m.county].name}</dd></div>}
              {m && <div><dt>School district</dt><dd>{m.districts.map(d => <Link key={d} to={`/school-districts/${d}`}>{shortDistrict(districtBySlug[d].name)}</Link>)}</dd></div>}
              {m && <div><dt>Local income tax</dt><dd>{pct(m.eit)}</dd></div>}
            </dl>
            {l.features.length > 0 && <><h2>Highlights</h2><ul className="ticks">{l.features.map(f => <li key={f}>{f}</li>)}</ul></>}
            {m && <p><Link className="text-link" to={`/explore?town=${m.slug}&mode=commute`}>See drive times from {m.name} on the map</Link></p>}
          </div>
          <aside className="card sticky">
            <h2>Tour this home</h2>
            <ContactForm compact intent={false} source={`Listing: ${l.street}`} defaultMessage={`I’d like to see ${l.street}, ${l.town}.`} />
          </aside>
        </div>
      </section>
      <CallStrip />
    </>
  )
}
