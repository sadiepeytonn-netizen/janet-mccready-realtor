// Downloads the map data into public/data/region.json:
//   - county and municipal boundaries (U.S. Census TIGERweb, current vintage)
//   - unified school district boundaries (U.S. Census TIGERweb)
//   - typical drive times from every town to the job centers in src/data/hubs.js (OSRM)
// Run once with `npm run data` and commit public/data/region.json. Re-run yearly.
// The Vercel build also runs it if region.json is missing.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { hubs } from '../src/data/hubs.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const areas = JSON.parse(fs.readFileSync(path.join(root, 'src/data/areas.json'), 'utf8'))
const OUT = path.join(root, 'public/data/region.json')
const TIGER = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb'
const OSRM = process.env.OSRM_URL || 'https://router.project-osrm.org'
const BBOX = [-76.25, 39.7, -74.68, 40.62]

if (process.argv.includes('--if-missing') && fs.existsSync(OUT)) {
  console.log('region.json already present, skipping download'); process.exit(0)
}

const sleep = ms => new Promise(r => setTimeout(r, ms))
async function getJson(url, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'janetmccready-site-data/1.0' } })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const j = await res.json()
      if (j.error) throw new Error(JSON.stringify(j.error))
      return j
    } catch (e) {
      if (i >= tries) throw new Error(`${url.slice(0, 120)}… failed: ${e.message}`)
      await sleep(1500 * i)
    }
  }
}

async function layerId(service, name) {
  const j = await getJson(`${TIGER}/${service}/MapServer/layers?f=json`)
  const l = j.layers.find(l => l.name === name && l.type === 'Feature Layer')
  if (!l) throw new Error(`Layer "${name}" not found in ${service}`)
  return l.id
}

function query(service, id, params) {
  const q = new URLSearchParams({ outSR: '4326', f: 'geojson', returnGeometry: 'true', geometryPrecision: '5', ...params })
  return getJson(`${TIGER}/${service}/MapServer/${id}/query?${q}`)
}

// ---------- geometry helpers ----------
function ringContains(ring, [x, y]) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
function contains(geom, pt) {
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates
  return polys.some(p => ringContains(p[0], pt) && !p.slice(1).some(h => ringContains(h, pt)))
}
function bounds(geom) {
  const b = [180, 90, -180, -90]
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates
  for (const p of polys) for (const [x, y] of p[0]) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y) }
  return b.map(v => +v.toFixed(4))
}

// ---------- main ----------
const countyCodes = areas.counties.map(c => `'${c.fips}'`).join(',')
const countyByFips = Object.fromEntries(areas.counties.map(c => [c.fips, c]))
const muniByCountyName = new Map(areas.municipalities.map(m => [m.county + '|' + m.dcedName, m]))

console.log('Finding Census layers…')
const [cousubId, countyId] = await Promise.all([
  layerId('tigerWMS_Current', 'County Subdivisions'),
  layerId('tigerWMS_Current', 'Counties'),
])
const sdId = await layerId('School', 'Unified School Districts')

console.log('Downloading boundaries…')
const counties = await query('tigerWMS_Current', countyId, {
  where: `STATE='42' AND COUNTY IN (${countyCodes})`, outFields: 'NAME,COUNTY,GEOID', maxAllowableOffset: '0.001',
})
const munis = await query('tigerWMS_Current', cousubId, {
  where: `STATE='42' AND COUNTY IN (${countyCodes})`, outFields: 'NAME,COUNTY,GEOID,INTPTLAT,INTPTLON', maxAllowableOffset: '0.0005',
})
const sds = await query('School', sdId, {
  where: `STATE='42'`, geometry: BBOX.join(','), geometryType: 'esriGeometryEnvelope', inSR: '4326',
  spatialRel: 'esriSpatialRelIntersects', outFields: 'NAME,GEOID', maxAllowableOffset: '0.0005',
})
console.log(`  ${counties.features.length} counties, ${munis.features.length} municipalities, ${sds.features.length} school districts`)

// Join Census municipalities to the DCED register by county + name.
const dcedName = n => n.toUpperCase().replace(/ TOWNSHIP$/, ' TWP').replace(/ BOROUGH$/, ' BORO').replace(/ TOWN$/, ' BORO').replace(/\./g, '')
const unmatched = []
const muniFeatures = []
for (const f of munis.features) {
  const p = f.properties
  const county = countyByFips[p.COUNTY]
  let m = muniByCountyName.get(county.slug + '|' + dcedName(p.NAME))
  if (!m) { // fall back to a looser name match (e.g. "St." vs "Saint", truncated register names)
    const base = dcedName(p.NAME).replace(/ (TWP|BORO|CITY)$/, '')
    m = areas.municipalities.find(x => x.county === county.slug && x.dcedName.replace(/ (TWP|BORO|CITY)$/, '').startsWith(base.slice(0, 12)))
  }
  if (!m) { unmatched.push(`${p.NAME} (${county.name})`); continue }
  muniFeatures.push({
    type: 'Feature', geometry: f.geometry,
    properties: { id: m.slug, geoid: p.GEOID, name: m.name, county: county.slug, district: m.districts[0], districts: m.districts.join(','), eit: m.eit,
      lng: +(+p.INTPTLON).toFixed(4), lat: +(+p.INTPTLAT).toFixed(4), bbox: bounds(f.geometry) },
  })
}
if (unmatched.length) console.warn('  Not in the DCED register (left off the map):', unmatched.join('; '))

// Match each Census school district to our district list by which towns' centers fall inside it.
const districtSlugs = new Set(areas.districts.map(d => d.slug))
const districtFeatures = []
for (const f of sds.features) {
  const votes = {}
  for (const m of muniFeatures) if (contains(f.geometry, [m.properties.lng, m.properties.lat])) for (const d of m.properties.districts.split(',')) votes[d] = (votes[d] || 0) + 1
  const best = Object.entries(votes).sort((a, b) => b[1] - a[1])[0]
  if (!best || !districtSlugs.has(best[0])) continue // a neighboring district outside Janet's five counties
  const d = areas.districts.find(x => x.slug === best[0])
  districtFeatures.push({ type: 'Feature', geometry: f.geometry, properties: { id: d.slug, geoid: f.properties.GEOID, name: d.name, county: d.primaryCounty, bbox: bounds(f.geometry) } })
}
const missing = areas.districts.filter(d => !districtFeatures.some(f => f.properties.id === d.slug))
if (missing.length) console.warn('  School districts without a Census boundary match:', missing.map(d => d.name).join('; '))

// Drive times: OSRM table, batched to stay under the public server's 100-coordinate limit.
console.log('Calculating drive times…')
const commutes = {}
const BATCH = 90
for (let i = 0; i < muniFeatures.length; i += BATCH) {
  const batch = muniFeatures.slice(i, i + BATCH)
  const coords = [...batch.map(f => `${f.properties.lng},${f.properties.lat}`), ...hubs.map(h => `${h.lng},${h.lat}`)].join(';')
  const src = batch.map((_, k) => k).join(';')
  const dst = hubs.map((_, k) => batch.length + k).join(';')
  try {
    const t = await getJson(`${OSRM}/table/v1/driving/${coords}?sources=${src}&destinations=${dst}&annotations=duration,distance`)
    batch.forEach((f, k) => {
      commutes[f.properties.id] = Object.fromEntries(hubs.map((h, j) => [h.id, [Math.round(t.durations[k][j] / 60), +(t.distances[k][j] / 1609.34).toFixed(1)]]))
    })
  } catch (e) { console.warn('  Drive times unavailable for a batch:', e.message) }
  await sleep(1200)
}

const region = {
  generated: new Date().toISOString().slice(0, 10),
  sources: {
    boundaries: 'U.S. Census Bureau TIGERweb (current vintage)',
    taxes: areas.source,
    commutes: 'OSRM routing on OpenStreetMap data, typical off-peak drive time',
  },
  counties: { type: 'FeatureCollection', features: counties.features.map(f => {
    const c = countyByFips[f.properties.COUNTY]
    return { type: 'Feature', geometry: f.geometry, properties: { id: c.slug, name: c.name, bbox: bounds(f.geometry) } }
  }) },
  municipalities: { type: 'FeatureCollection', features: muniFeatures },
  districts: { type: 'FeatureCollection', features: districtFeatures },
  commutes,
}
fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, JSON.stringify(region))
console.log(`Wrote ${path.relative(root, OUT)} (${(fs.statSync(OUT).size / 1024).toFixed(0)} KB): ${muniFeatures.length} towns, ${districtFeatures.length} districts, drive times for ${Object.keys(commutes).length} towns`)
