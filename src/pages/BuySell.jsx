import React from 'react'
import { Link } from 'react-router-dom'
import { PageHead, Faq, CallStrip, RatingBadge } from '../components/Bits.jsx'
import { ContactForm, HomeValueForm } from '../components/Forms.jsx'
import { buyingSteps, sellingSteps, generalFaqs } from '../data/content.js'

function Steps({ steps }) {
  return (
    <ol className="steps">
      {steps.map(s => <li key={s.title}><h3>{s.title}</h3><p>{s.body}</p></li>)}
    </ol>
  )
}

export function Buy() {
  return (
    <>
      <PageHead crumbs={[['Home', '/'], ['Buy', '/buy']]} title="Buying a home with Janet"
        lead="Most buyers start with a house they saw online. Janet starts with the area: the school district, the tax, the commute. Then the right houses are easy to spot.">
        <RatingBadge />
      </PageHead>
      <section className="section section--tight">
        <div className="container narrow">
          <h2>How it works</h2>
          <Steps steps={buyingSteps} />
          <p><Link className="btn btn--teal" to="/explore">Compare areas on the map</Link> <Link className="btn btn--line" to="/mortgage">Estimate a payment</Link></p>
        </div>
      </section>
      <section className="section section--tight">
        <div className="container narrow"><Faq items={generalFaqs.slice(0, 5)} /></div>
      </section>
      <section className="section section--tight" id="start">
        <div className="container narrow">
          <h2 className="section-title">Start your search</h2>
          <ContactForm source="Buy page" />
        </div>
      </section>
    </>
  )
}

export function Sell() {
  return (
    <>
      <PageHead crumbs={[['Home', '/'], ['Sell', '/sell']]} title="What’s your home worth?"
        lead="Get a home value review from Janet: recent sales near you, the homes you’d be competing with, and a price range you can plan around. No obligation to list." />
      <section className="section section--tight">
        <div className="container contact-split">
          <div>
            <h2>Selling with Janet</h2>
            <Steps steps={sellingSteps} />
            <p className="fine">Online estimates can miss by tens of thousands of dollars here, because they can’t see condition, updates, or which side of a township line the house is on.</p>
          </div>
          <div className="card">
            <h2>Request your home value</h2>
            <HomeValueForm />
          </div>
        </div>
      </section>
      <CallStrip title="Rather talk it through?" body="Janet can walk the house with you and give you a price range on the spot." />
    </>
  )
}
