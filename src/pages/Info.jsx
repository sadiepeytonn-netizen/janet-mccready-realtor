import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHead, Faq as FaqBlock, Stars, CallStrip, RatingBadge } from '../components/Bits.jsx'
import { ContactForm } from '../components/Forms.jsx'
import Icon from '../components/Icon.jsx'
import { agent, mapsUrl } from '../data/business.js'
import { reviews, generalFaqs } from '../data/content.js'

export function About() {
  return (
    <>
      <PageHead crumbs={[['Home', '/'], ['About', '/about']]} title="About Janet McCready" />
      <section className="section section--tight">
        <div className="container about">
          <img src={agent.photo} alt="Janet McCready" width="252" height="252" className="about__photo" />
          <div className="prose">
            {/* TODO: replace with Janet's own story (years in real estate, where she lives, what she enjoys). */}
            <p className="lead">Janet is a Realtor with {agent.brokerage} in Collegeville and a licensed mortgage loan originator, so she can help with both the house and the loan.</p>
            <p>She works with buyers, sellers and renters across Montgomery, Chester, Bucks and Delaware counties and Philadelphia. Clients describe working with her as stress-free, and she’s rated 5.0 on Google by {agent.rating.count} of them.</p>
            <p>Her approach starts with the area. Before touring a single house, Janet sits down with buyers and the map on this site to compare school districts, local taxes and commutes. That way every showing is a real contender.</p>
            <dl className="facts facts--wide">
              <div><dt>Brokerage</dt><dd>{agent.brokerage}</dd></div>
              <div><dt>PA license</dt><dd>{agent.license}</dd></div>
              {agent.nmls && <div><dt>NMLS</dt><dd>{agent.nmls}</dd></div>}
              <div><dt>Office</dt><dd>{agent.street}, {agent.city}, {agent.region} {agent.zip}</dd></div>
            </dl>
            <RatingBadge />
          </div>
        </div>
      </section>
      <CallStrip />
    </>
  )
}

export function Reviews() {
  return (
    <>
      <PageHead crumbs={[['Home', '/'], ['Reviews', '/reviews']]} title="What clients say">
        <p className="rating-big"><Stars size={26} /><span><strong>5.0</strong> from {agent.rating.count} Google reviews</span></p>
      </PageHead>
      <section className="section section--tight">
        <div className="container">
          <div className="quotes quotes--page">{reviews.map(r => <blockquote key={r.text}><p>{r.text}</p><footer>{r.author}</footer></blockquote>)}</div>
          <p><a className="btn btn--teal" href={agent.googleReviewsUrl} target="_blank" rel="noopener">Read all {agent.rating.count} reviews on Google</a></p>
        </div>
      </section>
      <CallStrip />
    </>
  )
}

export function Faq() {
  return (
    <>
      <PageHead crumbs={[['Home', '/'], ['FAQ', '/faq']]} title="Questions buyers and sellers ask" />
      <section className="section section--tight"><div className="container narrow"><FaqBlock items={generalFaqs} title="Frequently asked questions" /></div></section>
      <CallStrip />
    </>
  )
}

export function Contact() {
  const [about, setAbout] = useState('')
  useEffect(() => {
    const a = new URLSearchParams(window.location.search).get('about')
    if (a) setAbout(`I'm interested in homes in ${a}.`)
  }, [])
  return (
    <>
      <PageHead crumbs={[['Home', '/'], ['Contact', '/contact']]} title="Contact Janet" lead="Call or text for the fastest answer. Forms go straight to Janet’s inbox." />
      <section className="section section--tight">
        <div className="container contact-split">
          <div className="contact-ways">
            <a href={agent.phoneHref}><Icon name="phone" /><span><strong>{agent.phone}</strong>Call, mobile</span></a>
            <a href={agent.smsHref}><Icon name="sms" /><span><strong>Text Janet</strong>{agent.phone}</span></a>
            <a href={`mailto:${agent.email}`}><Icon name="mail" /><span><strong>Email</strong>{agent.email}</span></a>
            <a href={mapsUrl} target="_blank" rel="noopener"><Icon name="pin" /><span><strong>{agent.brokerage}</strong>{agent.street}, {agent.city}, {agent.region} {agent.zip}</span></a>
            <p className="fine">{agent.hours}.</p>
          </div>
          <div className="card"><ContactForm key={about} source="Contact page" defaultMessage={about} /></div>
        </div>
      </section>
    </>
  )
}

export function NotFound() {
  return (
    <PageHead title="That page isn’t here" lead="The link may be old, or the listing may have sold.">
      <p><Link className="btn btn--teal" to="/explore">Open the map</Link> <Link className="btn btn--line" to="/">Go to the home page</Link></p>
    </PageHead>
  )
}
