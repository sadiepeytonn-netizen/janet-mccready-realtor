import React, { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import MapExplorer from '../components/MapExplorer.jsx'
import { PageHead, Faq, CallStrip } from '../components/Bits.jsx'
import { ContactForm } from '../components/Forms.jsx'
import { counties, districts, districtBySlug, countyBySlug, muniBySlug, eitRange, pct, shortDistrict, areasYear } from '../lib/areas.js'
import { districtFaqs } from '../seo/meta.js'
import { loadRegion } from '../lib/region.js'
import { hubs } from '../data/hubs.js'
import { NotFound } from './Info.jsx'

export function SchoolDistricts() {
  const [q, setQ] = useState('')
  const match = d => !q || (d.name + ' ' + d.municipalities.map(m => muniBySlug[m].name).join(' ')).toLowerCase().includes(q.toLowerCase())
  return (
    <>
      <PageHead crumbs={[['Home', '/'], ['School districts', '/school-districts']]} title="School districts in the Philadelphia suburbs"
        lead={`All ${districts.length} public school districts across Janet’s five counties, with the towns each one serves and the ${areasYear} local income tax. In Pennsylvania, the municipality a home sits in decides its district.`}>
        <label className="filter"><span className="sr-only">Filter districts</span>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Filter by district or town, like Audubon or Upper Dublin" />
        </label>
      </PageHead>
      <section className="section section--tight">
        <div className="container">
          {counties.map(c => {
            const list = c.districts.map(id => districtBySlug[id]).filter(match)
            if (!list.length) return null
            return (
              <div key={c.slug} className="district-group">
                <h2><Link to={`/areas/${c.slug}`}>{c.name}</Link></h2>
                <ul className="district-list">
                  {list.map(d => (
                    <li key={d.slug}>
                      <Link to={`/school-districts/${d.slug}`}><strong>{d.name}</strong></Link>
                      <span>{d.municipalities.length} {d.municipalities.length === 1 ? 'town' : 'towns'}</span>
                      <span>Income tax {eitRange(d)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
          <p className="fine">Districts that cross county lines appear under each county. Tax rates: Pennsylvania DCED Act 32 register, {areasYear}. Boundaries: U.S. Census Bureau.</p>
        </div>
      </section>
      <CallStrip title="Not sure which district fits?" body="Tell Janet what matters most, and she’ll narrow it to two or three districts worth touring." />
    </>
  )
}

function useDistrictCommutes(slug) {
  const [c, setC] = useState(null)
  useEffect(() => { loadRegion().then(r => setC(r.district[slug]?.commute || null)).catch(() => {}) }, [slug])
  return c
}

export function DistrictPage() {
  const { slug } = useParams()
  const d = districtBySlug[slug]
  const commute = useDistrictCommutes(slug)
  const focus = useMemo(() => ({ kind: 'district', id: slug }), [slug])
  if (!d) return <NotFound />
  const munis = d.municipalities.map(s => muniBySlug[s])
  const countyNames = d.counties.map(c => countyBySlug[c].name)
  const short = shortDistrict(d.name)
  const neighbors = d.counties.flatMap(c => countyBySlug[c].districts).filter((x, i, a) => x !== d.slug && a.indexOf(x) === i).slice(0, 10)
  const zero = munis.filter(m => m.eit === 0)
  return (
    <>
      <PageHead crumbs={[['Home', '/'], ['School districts', '/school-districts'], [short, `/school-districts/${d.slug}`]]} title={`Living in the ${d.name}`}
        lead={`${short} serves ${munis.length} ${munis.length === 1 ? 'municipality' : 'municipalities'} in ${countyNames.join(' and ')}. Here’s what buyers want to know: which towns are in it, the local income tax, and how long the drive is.`} />
      <section className="section section--tight">
        <div className="container district-layout">
          <div className="district-map"><MapExplorer variant="focus" focus={focus} /></div>
          <div>
            <h2>Towns in the {short} district</h2>
            <table className="data-table">
              <thead><tr><th scope="col">Municipality</th><th scope="col">County</th><th scope="col">Income tax ({areasYear})</th></tr></thead>
              <tbody>
                {munis.map(m => (
                  <tr key={m.slug}>
                    <th scope="row"><Link to={`/explore?town=${m.slug}&mode=commute`}>{m.name}</Link>{m.districts.length > 1 && <small> (split with {m.districts.filter(x => x !== d.slug).map(x => shortDistrict(districtBySlug[x].name)).join(', ')})</small>}</th>
                    <td>{countyBySlug[m.county].name}</td>
                    <td>{pct(m.eit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="fine">
              {d.eitMin === d.eitMax ? `Every town in the district has the same resident earned income tax rate: ${pct(d.eitMin)}.` : `Resident earned income tax ranges from ${pct(d.eitMin)} to ${pct(d.eitMax)} depending on the town.`}
              {zero.length > 0 && zero.length < munis.length && ` ${zero.map(m => m.name).join(' and ')} levy none.`} Source: Pennsylvania DCED Act 32 register.
            </p>
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <h2>Drive times from the {short} district</h2>
          {commute ? (
            <table className="data-table data-table--commute">
              <thead><tr><th scope="col">To</th><th scope="col">Closest town</th><th scope="col">Farthest town</th><th scope="col">Average</th></tr></thead>
              <tbody>{hubs.filter(h => commute[h.id]).map(h => <tr key={h.id}><th scope="row">{h.name}<small>{h.detail}</small></th><td>{commute[h.id][0]} min</td><td>{commute[h.id][1]} min</td><td>{commute[h.id][2]} min</td></tr>)}</tbody>
            </table>
          ) : <p>Open the <Link to={`/explore?district=${d.slug}&mode=commute`}>interactive map</Link> to see drive times from each town in the district to Center City, King of Prussia, Conshohocken and other job centers.</p>}
          <p className="fine">Typical off-peak drive time from the center of each town. Rush hour will be longer.</p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container narrow">
          <Faq items={districtFaqs(d)} title={`${short} questions`} />
        </div>
      </section>

      <section className="section section--tight">
        <div className="container contact-split">
          <div>
            <h2>Looking for a home in {short}?</h2>
            <p>Janet can send you every listing in the district the day it hits the MLS, and tell you which streets and neighborhoods move fastest.</p>
            {neighbors.length > 0 && <>
              <h3>Nearby districts</h3>
              <ul className="inline-list">{neighbors.map(id => <li key={id}><Link to={`/school-districts/${id}`}>{shortDistrict(districtBySlug[id].name)}</Link></li>)}</ul>
            </>}
          </div>
          <div className="card"><ContactForm compact source={`District page: ${d.name}`} defaultMessage={`I'm interested in homes in the ${d.name}.`} /></div>
        </div>
      </section>
    </>
  )
}
