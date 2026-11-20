import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { agent } from '../data/business.js'
import { formatPrice } from '../data/listings.js'
import Icon from './Icon.jsx'

export function Crumbs({ items }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <ol>{items.map(([label, to], i) => <li key={to}>{i === items.length - 1 ? <span aria-current="page">{label}</span> : <Link to={to}>{label}</Link>}</li>)}</ol>
    </nav>
  )
}

export function PageHead({ crumbs, title, lead, children }) {
  return (
    <section className="page-head">
      <div className="container">
        {crumbs && <Crumbs items={crumbs} />}
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
        {children}
      </div>
    </section>
  )
}

export function Stars({ size = 18 }) {
  return <span className="stars" aria-hidden="true">{[0, 1, 2, 3, 4].map(i => <Icon key={i} name="star" size={size} />)}</span>
}

export function RatingBadge() {
  return (
    <a className="rating" href={agent.googleReviewsUrl} target="_blank" rel="noopener">
      <Stars size={16} /><span><strong>{agent.rating.value.toFixed(1)}</strong> from {agent.rating.count} Google reviews</span>
    </a>
  )
}

export function Faq({ items, title = 'Questions buyers ask' }) {
  const [open, setOpen] = useState(0)
  return (
    <section className="faq">
      <h2>{title}</h2>
      {items.map(([q, a], i) => (
        <div key={q} className={'faq__item' + (open === i ? ' open' : '')}>
          <h3><button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>{q}<Icon name={open === i ? 'close' : 'plus'} size={18} /></button></h3>
          {/* Answers stay in the HTML for crawlers; collapsed ones are visually hidden. */}
          <div className="faq__a" hidden={open !== i}><p>{a}</p></div>
        </div>
      ))}
    </section>
  )
}

export function ListingCard({ l }) {
  return (
    <Link to={`/homes/${l.slug}`} className="listing-card">
      <div className="listing-card__img">
        {l.photos[0] ? <img src={l.photos[0]} alt={`${l.street}, ${l.town}`} loading="lazy" /> : <HouseSketch seed={l.slug} />}
        <span className="listing-card__status">{l.sample ? 'Sample listing' : l.status}</span>
      </div>
      <div className="listing-card__body">
        <p className="listing-card__price">{formatPrice(l.price)}</p>
        <p className="listing-card__addr">{l.street}, {l.town}</p>
        <p className="listing-card__spec">{l.beds} bd <span>/</span> {l.baths} ba <span>/</span> {l.sqft.toLocaleString()} sq ft</p>
      </div>
    </Link>
  )
}

// Placeholder art for listings without photos: a simple elevation drawing.
export function HouseSketch({ seed = '' }) {
  const n = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0)
  const wide = 60 + (n % 3) * 14
  return (
    <svg viewBox="0 0 200 130" className="house-sketch" aria-hidden="true">
      <rect width="200" height="130" fill="#e7ebe5" />
      <path d={`M${100 - wide} 70 L100 ${30 + (n % 2) * 6} L${100 + wide} 70`} fill="none" stroke="#1d2a2c" strokeWidth="2" />
      <rect x={100 - wide + 10} y="70" width={(wide - 10) * 2} height="44" fill="#fbfbf9" stroke="#1d2a2c" strokeWidth="2" />
      <rect x="92" y="88" width="16" height="26" fill="#245e5a" />
      {[-1, 1].map(s => <rect key={s} x={100 + s * (wide / 2) - 8} y="80" width="16" height="14" fill="#cfd8d2" stroke="#1d2a2c" strokeWidth="1.5" />)}
      <line x1="0" y1="114" x2="200" y2="114" stroke="#a8823e" strokeWidth="2" />
    </svg>
  )
}

export function CallStrip({ title = 'Talk it through with Janet', body = 'Call or text Janet directly. She’s available daily until 8 PM.' }) {
  return (
    <section className="call-strip">
      <div className="container call-strip__inner">
        <img src={agent.photo} alt="Janet McCready" width="88" height="88" loading="lazy" />
        <div>
          <h2>{title}</h2>
          <p>{body}</p>
        </div>
        <div className="call-strip__actions">
          <a className="btn btn--gold" href={agent.phoneHref}><Icon name="phone" size={18} />{agent.phone}</a>
          <a className="btn btn--line-light" href={agent.smsHref}><Icon name="sms" size={18} />Text</a>
        </div>
      </div>
    </section>
  )
}
