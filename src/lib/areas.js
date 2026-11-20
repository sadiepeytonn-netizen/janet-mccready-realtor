import areas from '../data/areas.json'
import { placeAliases } from '../data/places.js'

export const { counties, districts, municipalities } = areas
export const areasYear = areas.year
export const countyBySlug = Object.fromEntries(counties.map(c => [c.slug, c]))
export const districtBySlug = Object.fromEntries(districts.map(d => [d.slug, d]))
export const muniBySlug = Object.fromEntries(municipalities.map(m => [m.slug, m]))

export const pct = n => (n === 0 ? 'None' : `${+n.toFixed(3)}%`)
export const eitRange = d => d.eitMin === d.eitMax ? pct(d.eitMin) : `${pct(d.eitMin)} to ${pct(d.eitMax)}`

// "Spring-Ford Area School District" -> "Spring-Ford Area"
export const shortDistrict = name => name.replace(/^School District of /, '').replace(/ School District$/, '')

export function districtSummary(d) {
  const munis = d.municipalities.map(s => muniBySlug[s])
  const countyNames = d.counties.map(c => countyBySlug[c].name)
  return { munis, countyNames }
}

// Search index used by the map and the hero search box.
export const searchIndex = [
  ...counties.map(c => ({ kind: 'county', id: c.slug, label: c.name, sub: `${c.municipalities} municipalities` })),
  ...districts.map(d => ({ kind: 'district', id: d.slug, label: d.name, sub: d.counties.map(c => countyBySlug[c].name).join(', ') })),
  ...municipalities.map(m => ({ kind: 'town', id: m.slug, label: m.name, sub: countyBySlug[m.county].name })),
  ...placeAliases.map(a => ({ kind: 'town', id: a.towns[0], label: a.name, sub: 'In ' + a.towns.map(t => muniBySlug[t].name).join(' and ') })),
]

export function searchAreas(q, limit = 8) {
  const s = q.trim().toLowerCase()
  if (!s) return []
  const scored = []
  for (const item of searchIndex) {
    const l = item.label.toLowerCase()
    const i = l.indexOf(s)
    if (i === -1) continue
    scored.push([i === 0 ? 0 : l.includes(' ' + s) ? 1 : 2, item.kind === 'district' ? 0 : item.kind === 'town' ? 1 : 2, l.length, item])
  }
  return scored.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).slice(0, limit).map(x => x[3])
}
