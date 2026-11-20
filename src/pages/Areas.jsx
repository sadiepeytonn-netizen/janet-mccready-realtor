import React, { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import MapExplorer from '../components/MapExplorer.jsx'
import { PageHead, CallStrip } from '../components/Bits.jsx'
import { counties, countyBySlug, districtBySlug, municipalities, eitRange, pct, shortDistrict, areasYear } from '../lib/areas.js'
import { countyNotes } from '../data/content.js'
import { NotFound } from './Info.jsx'

export function Areas() {
  return (
    <>
      <PageHead crumbs={[['Home', '/'], ['Areas', '/areas']]} title="Where Janet works"
        lead="Five counties around Philadelphia, from her office in Collegeville. Pick one for its school districts, towns and tax rates." />
      <section className="section section--tight">
        <div className="container county-cards">
          {counties.map(c => (
            <Link key={c.slug} to={`/areas/${c.slug}`} className="county-card">
              <h2>{c.name}</h2>
              <p>{countyNotes[c.slug]}</p>
              <span>{c.districts.length} school {c.districts.length === 1 ? 'district' : 'districts'}, {c.municipalities} {c.municipalities === 1 ? 'municipality' : 'municipalities'}</span>
            </Link>
          ))}
        </div>
      </section>
      <CallStrip />
    </>
  )
}

export function CountyPage() {
  const { slug } = useParams()
  const c = countyBySlug[slug]
  const focus = useMemo(() => ({ kind: 'county', id: slug }), [slug])
  if (!c) return <NotFound />
  const towns = municipalities.filter(m => m.county === c.slug)
  const rates = towns.map(m => m.eit)
  const where = c.slug === 'philadelphia' ? 'Philadelphia' : c.name
  return (
    <>
      <PageHead crumbs={[['Home', '/'], ['Areas', '/areas'], [c.name, `/areas/${c.slug}`]]} title={`Buying a home in ${where}`} lead={countyNotes[c.slug]} />
      <section className="section section--tight">
        <div className="container district-layout">
          <div className="district-map"><MapExplorer variant="focus" focus={focus} /></div>
          <div>
            <dl className="facts facts--wide">
              <div><dt>County seat</dt><dd>{c.seat}</dd></div>
              <div><dt>School districts</dt><dd>{c.districts.length}</dd></div>
              <div><dt>Municipalities</dt><dd>{c.municipalities}</dd></div>
              <div><dt>Income tax ({areasYear})</dt><dd>{Math.min(...rates) === Math.max(...rates) ? pct(rates[0]) : `${pct(Math.min(...rates))} to ${pct(Math.max(...rates))}`}</dd></div>
            </dl>
            <p><Link className="btn btn--teal" to={`/explore?county=${c.slug}`}>Explore {where} on the map</Link></p>
          </div>
        </div>
      </section>
      <section className="section section--tight">
        <div className="container">
          <h2>School districts in {where}</h2>
          <ul className="district-list">
            {c.districts.map(id => { const d = districtBySlug[id]; return (
              <li key={id}><Link to={`/school-districts/${id}`}><strong>{d.name}</strong></Link><span>{d.municipalities.length} towns</span><span>Income tax {eitRange(d)}</span></li>
            ) })}
          </ul>
        </div>
      </section>
      {towns.length > 1 && (
        <section className="section section--tight">
          <div className="container">
            <h2>Every township and borough</h2>
            <ul className="town-columns">
              {towns.map(m => <li key={m.slug}><Link to={`/explore?town=${m.slug}&mode=commute`}>{m.name}</Link> <span>{m.districts.map(d => shortDistrict(districtBySlug[d].name)).join(' / ')}, {pct(m.eit)}</span></li>)}
            </ul>
          </div>
        </section>
      )}
      <CallStrip title={`Thinking about ${where}?`} />
    </>
  )
}
