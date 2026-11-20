import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import MapExplorer, { AreaSearch } from '../components/MapExplorer.jsx'
import { ListingCard, RatingBadge, Stars, CallStrip } from '../components/Bits.jsx'
import Icon from '../components/Icon.jsx'
import { agent } from '../data/business.js'
import { listings } from '../data/listings.js'
import { reviews } from '../data/content.js'
import { counties, districtBySlug, shortDistrict, municipalities, districts } from '../lib/areas.js'
import { hubs } from '../data/hubs.js'

export default function Home() {
  const navigate = useNavigate()
  const onChoose = item => navigate(`/explore?${item.kind}=${item.id}${item.kind === 'town' ? '&mode=commute' : ''}`)
  return (
    <>
      <section className="hero">
        <div className="hero__copy">
          <h1>Know the neighborhood before you tour the house.</h1>
          <p className="lead">Janet McCready helps families buy and sell across Montgomery, Chester, Bucks and Delaware counties. Start where she starts with every client: which school district, what you’ll pay in local tax, and how long the drive to work really is.</p>
          <AreaSearch onChoose={onChoose} placeholder="Try Collegeville, Spring-Ford or Blue Bell" />
          <div className="hero__actions">
            <Link className="btn btn--teal" to="/explore">Open the full map</Link>
            <Link className="btn btn--line" to="/sell">What’s my home worth?</Link>
          </div>
          <RatingBadge />
        </div>
        <div className="hero__map">
          <MapExplorer variant="hero" />
        </div>
      </section>

      <section className="section layers">
        <div className="container">
          <h2 className="section-title">Three questions the map answers in seconds</h2>
          <div className="layers__grid">
            <Link to="/explore" className="layer-card">
              <Icon name="school" size={28} />
              <h3>Which school district is it?</h3>
              <p>{districts.length} districts drawn from Census boundaries. In Pennsylvania the township decides the district, not the ZIP code, so a “Collegeville” address can land in three different districts.</p>
            </Link>
            <Link to="/explore?mode=tax" className="layer-card">
              <span className="layer-card__big">%</span>
              <h3>What’s the local income tax?</h3>
              <p>2026 earned income tax for all {municipalities.length} towns, from none in Lower Merion to over 2% in a few older boroughs and cities. It comes out of every paycheck, so it belongs in the budget.</p>
            </Link>
            <Link to="/explore?mode=commute" className="layer-card">
              <Icon name="car" size={28} />
              <h3>How far is the drive?</h3>
              <p>Typical drive times from every town to {hubs.slice(0, 4).map(h => h.name).join(', ')} and more. Pick a destination and the whole map recolors.</p>
            </Link>
          </div>
        </div>
      </section>

      <section className="section split">
        <div className="container split__inner">
          <div className="split__photo">
            <img src={agent.photo} alt="Janet McCready, Realtor" width="252" height="252" />
          </div>
          <div>
            <h2 className="section-title">One person for the house and the loan</h2>
            <p>Janet is a Realtor with {agent.brokerage} and a licensed mortgage loan originator. Buyers get pre-approved, talk through payments and negotiate the offer with the same person, so nothing gets lost between agent and lender.</p>
            <p>Sellers get a pricing plan built on what has actually sold nearby, and a buyer pool she already knows because she’s pre-approving them.</p>
            <div className="split__links">
              <Link className="btn btn--ink" to="/buy">How buying works</Link>
              <Link className="btn btn--line" to="/mortgage">Payment calculator</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section homes-strip">
        <div className="container">
          <div className="section-head">
            <h2 className="section-title">Featured homes</h2>
            <Link to="/homes" className="text-link">All homes</Link>
          </div>
          <div className="listing-grid">{listings.slice(0, 3).map(l => <ListingCard key={l.slug} l={l} />)}</div>
        </div>
      </section>

      <section className="section reviews-band">
        <div className="container">
          <div className="reviews-band__head">
            <Stars size={22} />
            <p><strong>5.0 on Google</strong> from {agent.rating.count} reviews</p>
          </div>
          <div className="quotes">
            {reviews.map(r => <blockquote key={r.text}><p>{r.text}</p><footer>{r.author}</footer></blockquote>)}
          </div>
          <Link className="text-link text-link--light" to="/reviews">Read more reviews</Link>
        </div>
      </section>

      <section className="section directory">
        <div className="container">
          <h2 className="section-title">School districts by county</h2>
          <div className="directory__cols">
            {counties.map(c => (
              <div key={c.slug}>
                <h3><Link to={`/areas/${c.slug}`}>{c.name}</Link></h3>
                <ul>{c.districts.map(id => <li key={id}><Link to={`/school-districts/${id}`}>{shortDistrict(districtBySlug[id].name)}</Link></li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CallStrip />
    </>
  )
}
