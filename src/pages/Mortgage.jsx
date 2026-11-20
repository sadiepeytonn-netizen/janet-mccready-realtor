import React, { useMemo, useState } from 'react'
import { PageHead, CallStrip } from '../components/Bits.jsx'
import { PreApprovalForm } from '../components/Forms.jsx'
import { EqualHousing } from '../components/Footer.jsx'
import { agent } from '../data/business.js'
import { municipalities, muniBySlug, pct } from '../lib/areas.js'

const money = n => '$' + Math.round(n).toLocaleString('en-US')

function payment(principal, ratePct, years) {
  const r = ratePct / 100 / 12, n = years * 12
  if (principal <= 0) return 0
  return r === 0 ? principal / n : (principal * r) / (1 - Math.pow(1 + r, -n))
}

export default function Mortgage() {
  const [price, setPrice] = useState(500000)
  const [downPct, setDownPct] = useState(10)
  const [rate, setRate] = useState(6.5)
  const [years, setYears] = useState(30)
  const [taxRate, setTaxRate] = useState(1.8)
  const [insurance, setInsurance] = useState(1500)
  const [income, setIncome] = useState(140000)
  const [town, setTown] = useState('')

  const r = useMemo(() => {
    const loan = price * (1 - downPct / 100)
    const pi = payment(loan, rate, years)
    const tax = (price * taxRate) / 100 / 12
    const ins = insurance / 12
    const pmi = downPct < 20 ? (loan * 0.005) / 12 : 0
    const total = pi + tax + ins + pmi
    const eit = town ? (income * muniBySlug[town].eit) / 100 / 12 : 0
    return { loan, pi, tax, ins, pmi, total, eit }
  }, [price, downPct, rate, years, taxRate, insurance, income, town])

  const parts = [['Principal and interest', r.pi, '#245e5a'], ['Property tax', r.tax, '#a8823e'], ['Insurance', r.ins, '#6c7fa3'], ['PMI', r.pmi, '#a0665c']].filter(p => p[1] > 0)
  const ready = agent.nmls && agent.lender

  return (
    <>
      <PageHead crumbs={[['Home', '/'], ['Mortgage', '/mortgage']]} title="Payment calculator and pre-approval"
        lead="Janet is a Realtor and a licensed mortgage loan originator. Run the numbers here, then get pre-approved with the same person who’ll write your offer." />
      {!ready && <div className="container"><p className="pending" role="note">Lender details pending: add Janet’s NMLS ID and lender name in <code>src/data/business.js</code> before launch.</p></div>}
      <section className="section section--tight">
        <div className="container calc">
          <form className="calc__inputs" onSubmit={e => e.preventDefault()}>
            <label>Home price<span className="calc__val">{money(price)}</span>
              <input type="range" min="150000" max="1500000" step="5000" value={price} onChange={e => setPrice(+e.target.value)} /></label>
            <label>Down payment<span className="calc__val">{downPct}% ({money(price * downPct / 100)})</span>
              <input type="range" min="3" max="50" step="1" value={downPct} onChange={e => setDownPct(+e.target.value)} /></label>
            <div className="form__row">
              <label>Interest rate (%)<input type="number" step="0.125" min="0" max="15" value={rate} onChange={e => setRate(+e.target.value)} /></label>
              <label>Loan term<select value={years} onChange={e => setYears(+e.target.value)}><option value="30">30 years</option><option value="20">20 years</option><option value="15">15 years</option></select></label>
            </div>
            <div className="form__row">
              <label>Property tax (% of price per year)<input type="number" step="0.1" min="0" max="5" value={taxRate} onChange={e => setTaxRate(+e.target.value)} /></label>
              <label>Home insurance ($ per year)<input type="number" step="50" min="0" value={insurance} onChange={e => setInsurance(+e.target.value)} /></label>
            </div>
            <fieldset className="calc__eit">
              <legend>Local income tax (optional)</legend>
              <div className="form__row">
                <label>Household wages ($ per year)<input type="number" step="1000" min="0" value={income} onChange={e => setIncome(+e.target.value)} /></label>
                <label>Town you’re considering<select value={town} onChange={e => setTown(e.target.value)}>
                  <option value="">Choose a town</option>
                  {municipalities.map(m => <option key={m.slug} value={m.slug}>{m.name} ({pct(m.eit)})</option>)}
                </select></label>
              </div>
            </fieldset>
            <p className="fine">Property tax varies with each home’s assessment and millage; use the listing’s actual tax bill when you have it. PMI is estimated at 0.5% of the loan per year. Rates shown are examples, not a quote.</p>
          </form>
          <div className="calc__result" aria-live="polite">
            <p className="calc__label">Estimated monthly housing payment</p>
            <p className="calc__total">{money(r.total)}</p>
            <div className="calc__bar">{parts.map(([l, v, c]) => <span key={l} style={{ width: `${(v / r.total) * 100}%`, background: c }} title={l} />)}</div>
            <ul className="calc__parts">{parts.map(([l, v, c]) => <li key={l}><i style={{ background: c }} />{l}<strong>{money(v)}</strong></li>)}</ul>
            <p className="calc__loan">Loan amount {money(r.loan)}</p>
            {town && <p className="calc__eit-out">Plus about <strong>{money(r.eit)}</strong> a month in local earned income tax in {muniBySlug[town].name}, withheld from paychecks.</p>}
          </div>
        </div>
      </section>
      <section className="section section--tight" id="pre-approval">
        <div className="container contact-split">
          <div>
            <h2>Get pre-approved</h2>
            <p>A pre-approval letter tells sellers you can close. With Janet you’ll talk through conventional, FHA, VA and first-time buyer options, and what each one means for your offer.</p>
            <p>Answer a few questions and Janet will call to go over the next steps. The full application happens later through a secure portal.</p>
            <EqualHousing lender />
            {ready && <p className="fine">{agent.name}, NMLS #{agent.nmls}, {agent.lender}. Not a commitment to lend. All loans subject to credit approval and property eligibility.</p>}
          </div>
          <div className="card"><PreApprovalForm /></div>
        </div>
      </section>
      <CallStrip title="Questions about a loan?" />
    </>
  )
}
