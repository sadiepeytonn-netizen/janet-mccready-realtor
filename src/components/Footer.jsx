import React from 'react'
import { Link } from 'react-router-dom'
import { agent, mapsUrl } from '../data/business.js'
import { counties } from '../lib/areas.js'
import Icon from './Icon.jsx'

export function EqualHousing({ lender }) {
  return (
    <span className="eho">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 2 2 9h2v12h16V9h2zm-5 9h10v2H7zm0 4h10v2H7z" fill="currentColor" /></svg>
      {lender ? 'Equal Housing Lender' : 'Equal Housing Opportunity'}
    </span>
  )
}

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div>
          <p className="site-footer__name">Janet McCready</p>
          <p>Realtor and mortgage loan originator with {agent.brokerage}.</p>
          <p><a href={mapsUrl} target="_blank" rel="noopener">{agent.street}<br />{agent.city}, {agent.region} {agent.zip}</a></p>
          <p><a href={agent.phoneHref}>{agent.phone}</a><br /><a href={`mailto:${agent.email}`}>{agent.email}</a></p>
          <div className="site-footer__social">
            {agent.facebook && <a href={agent.facebook} aria-label="Facebook" rel="noopener" target="_blank"><Icon name="facebook" /></a>}
            {agent.linkedin && <a href={agent.linkedin} aria-label="LinkedIn" rel="noopener" target="_blank"><Icon name="linkedin" /></a>}
          </div>
        </div>
        <nav aria-label="Footer: explore">
          <h2>Explore</h2>
          <Link to="/explore">Interactive map</Link>
          <Link to="/school-districts">School districts</Link>
          <Link to="/homes">Featured homes</Link>
          <Link to="/faq">Buyer and seller FAQ</Link>
        </nav>
        <nav aria-label="Footer: areas">
          <h2>Areas</h2>
          {counties.map(c => <Link key={c.slug} to={`/areas/${c.slug}`}>{c.name}</Link>)}
        </nav>
        <nav aria-label="Footer: work with Janet">
          <h2>Work with Janet</h2>
          <Link to="/buy">Buy a home</Link>
          <Link to="/sell">What’s my home worth?</Link>
          <Link to="/mortgage">Get pre-approved</Link>
          <Link to="/reviews">Reviews</Link>
          <Link to="/contact">Contact</Link>
        </nav>
      </div>
      <div className="container site-footer__legal">
        <EqualHousing />
        <p>{agent.name}, {agent.licenseLabel} {agent.license}. Each Realty ONE Group office is independently owned and operated. {agent.brokerage}, {agent.street}, {agent.city}, {agent.region} {agent.zip}.</p>
        {agent.nmls && <p>Mortgage services: {agent.name}, NMLS #{agent.nmls}{agent.lender ? `, ${agent.lender}` : ''}. Equal Housing Lender. Not a commitment to lend; all loans subject to credit approval. <a href="https://www.nmlsconsumeraccess.org/" target="_blank" rel="noopener">NMLS Consumer Access</a>.</p>}
        <p>Map data: U.S. Census Bureau boundaries, Pennsylvania DCED Act 32 tax register, drive times from OSRM and © OpenStreetMap contributors. School assignments can change; confirm with the district before buying.</p>
        <p>© {new Date().getFullYear()} Janet McCready. <Link to="/faq">FAQ</Link></p>
      </div>
    </footer>
  )
}
