// Loads public/data/region.json (built by `npm run data`) once and indexes it.
import { hubs } from '../data/hubs.js'

let promise
export function loadRegion() {
  if (!promise) {
    promise = fetch('/data/region.json')
      .then(r => { if (!r.ok) throw new Error('missing'); return r.json() })
      .then(prepare)
    promise.catch(() => { promise = null })
  }
  return promise
}

const PALETTE = ['#2f6f68', '#b08a4a', '#6c7fa3', '#a0665c', '#5f8a52', '#8a6a9e', '#4f8fa6', '#c29a6b']

function prepare(r) {
  const muni = {}, district = {}, county = {}
  for (const f of r.municipalities.features) {
    const c = r.commutes[f.properties.id] || {}
    for (const h of hubs) f.properties['c_' + h.id] = c[h.id] ? c[h.id][0] : -1
    muni[f.properties.id] = f.properties
  }
  for (const f of r.counties.features) county[f.properties.id] = f.properties

  // District label points and average drive times, from member towns.
  for (const f of r.districts.features) {
    const p = f.properties
    const members = Object.values(muni).filter(m => m.districts.split(',').includes(p.id))
    p.towns = members.map(m => m.id)
    const pts = members.length ? members : [{ lng: (p.bbox[0] + p.bbox[2]) / 2, lat: (p.bbox[1] + p.bbox[3]) / 2 }]
    p.lng = pts.reduce((s, m) => s + m.lng, 0) / pts.length
    p.lat = pts.reduce((s, m) => s + m.lat, 0) / pts.length
    p.commute = {}
    for (const h of hubs) {
      const vals = members.map(m => m['c_' + h.id]).filter(v => v >= 0)
      p.commute[h.id] = vals.length ? [Math.min(...vals), Math.max(...vals), Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)] : null
    }
    district[p.id] = p
  }

  // Greedy colouring so neighbouring districts get different colours.
  const feats = r.districts.features
  const touches = (a, b) => !(a[2] < b[0] || b[2] < a[0] || a[3] < b[1] || b[3] < a[1])
  feats.sort((a, b) => b.properties.towns.length - a.properties.towns.length)
  for (const f of feats) {
    const used = new Set(feats.filter(g => g !== f && g.properties.color && touches(f.properties.bbox, g.properties.bbox)).map(g => g.properties.color))
    f.properties.color = PALETTE.find(c => !used.has(c)) || PALETTE[f.properties.towns.length % PALETTE.length]
  }

  const labels = {
    type: 'FeatureCollection',
    features: feats.map(f => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [f.properties.lng, f.properties.lat] }, properties: { id: f.properties.id, label: f.properties.name.replace(/^School District of /, '').replace(/ School District$/, '') } })),
  }
  const townLabels = {
    type: 'FeatureCollection',
    features: r.municipalities.features.map(f => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [f.properties.lng, f.properties.lat] }, properties: { id: f.properties.id, label: f.properties.name.replace(/ (Township|Borough)$/, '') } })),
  }
  return { ...r, muni, district, county, labels, townLabels }
}

export const REGION_BOUNDS = [[-76.2, 39.72], [-74.72, 40.6]]
