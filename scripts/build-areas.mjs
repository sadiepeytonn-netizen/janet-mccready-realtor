// Builds src/data/areas.json from the PA DCED Act 32 register (2026):
// every municipality in Janet's five counties, its school district and its
// earned income tax (EIT) rate. Runs offline — the register ships in /scripts.
// Run: node scripts/build-areas.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const rows = JSON.parse(fs.readFileSync(path.join(root, 'scripts/pa-eit-rates-2026.json'), 'utf8'))

export const COUNTIES = [
  { key: 'MONTGOMERY', slug: 'montgomery-county', name: 'Montgomery County', short: 'Montco', fips: '091', seat: 'Norristown' },
  { key: 'CHESTER', slug: 'chester-county', name: 'Chester County', short: 'Chester County', fips: '029', seat: 'West Chester' },
  { key: 'BUCKS', slug: 'bucks-county', name: 'Bucks County', short: 'Bucks', fips: '017', seat: 'Doylestown' },
  { key: 'DELAWARE', slug: 'delaware-county', name: 'Delaware County', short: 'Delco', fips: '045', seat: 'Media' },
  { key: 'PHILADELPHIA', slug: 'philadelphia', name: 'Philadelphia', short: 'Philly', fips: '101', seat: 'Philadelphia' },
]
const countyByKey = Object.fromEntries(COUNTIES.map(c => [c.key, c]))

const DISTRICT_NAMES = {
  'PHILADELPHIA CITY S D': 'School District of Philadelphia',
  'KENNETT CONSOLIDATD S D': 'Kennett Consolidated School District',
  'WALLINGFRD-SWARTHMR S D': 'Wallingford-Swarthmore School District',
  'UNIONVILLE-CHADDS FORD': 'Unionville-Chadds Ford School District',
  'OWEN J ROBERTS S D': 'Owen J. Roberts School District',
  'QUAKERTOWN COMM S D': 'Quakertown Community School District',
  'CHELTENHAM TWP S D': 'Cheltenham School District',
  'HAVERFORD TWP S D': 'Haverford Township School District',
  'SOUTHEAST DELCO S D': 'Southeast Delco School District',
  'PENN-DELCO S D': 'Penn-Delco School District',
  'CHESTER-UPLAND S D': 'Chester Upland School District',
}

const titleCase = s => s.toLowerCase().replace(/(^|[\s\-'(])([a-z])/g, (m, a, b) => a + b.toUpperCase())
  .replace(/\bMc([a-z])/g, (m, a) => 'Mc' + a.toUpperCase())

function districtName(raw) {
  if (DISTRICT_NAMES[raw]) return DISTRICT_NAMES[raw]
  let s = raw.replace(/\s+S D$/, '').replace(/\bTWP\b/, 'TOWNSHIP').replace(/\bBORO\b/, 'BOROUGH').replace(/\bCOMM\b/, 'COMMUNITY')
  return titleCase(s) + ' School District'
}

function muniName(raw) {
  if (raw === 'PHILADELPHIA CITY') return 'Philadelphia'
  if (/ CITY$/.test(raw)) return 'City of ' + titleCase(raw.replace(/ CITY$/, ''))
  return titleCase(raw.replace(/ TWP$/, ' TOWNSHIP').replace(/ BORO$/, ' BOROUGH'))
}
const muniType = raw => / TWP$/.test(raw) ? 'township' : / BORO$/.test(raw) ? 'borough' : 'city'
const slugify = s => s.toLowerCase().replace(/\./g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const inArea = rows.filter(r => countyByKey[r.county])
const districts = new Map()
const municipalities = []
const seen = new Set()

for (const r of inArea) {
  const key = r.county + '|' + r.municipality
  const dName = districtName(r.schoolDistrict)
  const dSlug = slugify(dName)
  if (!districts.has(dSlug)) districts.set(dSlug, { slug: dSlug, name: dName, code: r.schoolDistrictCode, counties: {}, municipalities: [], schoolEit: r.schoolRate })
  const d = districts.get(dSlug)
  const county = countyByKey[r.county]
  if (seen.has(key)) {
    // A few municipalities are split between two districts; list them under both.
    const m = municipalities.find(x => x.key === key)
    if (!m.districts.includes(dSlug)) m.districts.push(dSlug)
  } else {
    seen.add(key)
    municipalities.push({
      key, slug: slugify(muniName(r.municipality) + '-' + county.short), name: muniName(r.municipality), type: muniType(r.municipality),
      dcedName: r.municipality, county: county.slug, districts: [dSlug],
      eit: r.totalRate, eitMunicipal: r.municipalRate, eitSchool: r.schoolRate, nonResidentEit: r.nonResidentRate, lst: r.lst,
    })
  }
  d.counties[county.slug] = (d.counties[county.slug] || 0) + 1
  if (!d.municipalities.includes(key)) d.municipalities.push(key)
}

const out = {
  source: 'Pennsylvania DCED Act 32 EIT register, 2026 rates',
  year: 2026,
  counties: COUNTIES.map(c => ({
    ...c,
    municipalities: municipalities.filter(m => m.county === c.slug).length,
    districts: [...districts.values()].filter(d => d.counties[c.slug]).sort((a, b) => a.name.localeCompare(b.name)).map(d => d.slug),
  })),
  districts: [...districts.values()].map(d => {
    const counties = Object.entries(d.counties).sort((a, b) => b[1] - a[1]).map(([k]) => k)
    const munis = d.municipalities.map(k => municipalities.find(m => m.key === k))
    const rates = munis.map(m => m.eit)
    return { slug: d.slug, name: d.name, code: d.code, counties, primaryCounty: counties[0],
      municipalities: munis.map(m => m.slug), eitMin: Math.min(...rates), eitMax: Math.max(...rates) }
  }).sort((a, b) => a.name.localeCompare(b.name)),
  municipalities: municipalities.map(({ key, ...m }) => m).sort((a, b) => a.name.localeCompare(b.name)),
}
fs.writeFileSync(path.join(root, 'src/data/areas.json'), JSON.stringify(out))
console.log(`areas.json: ${out.counties.length} counties, ${out.districts.length} school districts, ${out.municipalities.length} municipalities`)
