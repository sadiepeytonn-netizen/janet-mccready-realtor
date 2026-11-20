import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import 'maplibre-gl/dist/maplibre-gl.css'
import { loadRegion, REGION_BOUNDS } from '../lib/region.js'
import { hubs, hubById } from '../data/hubs.js'
import { listings, formatPrice } from '../data/listings.js'
import { agent } from '../data/business.js'
import { districtBySlug, muniBySlug, countyBySlug, counties, pct, eitRange, searchAreas, shortDistrict, areasYear } from '../lib/areas.js'
import Icon from './Icon.jsx'

const STYLE = 'https://tiles.openfreemap.org/styles/positron'
const FALLBACK_STYLE = { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#eceee9' } }] }

export const MODES = [
  { id: 'districts', label: 'School districts' },
  { id: 'commute', label: 'Commute' },
  { id: 'tax', label: 'Income tax' },
]
const COMMUTE_STEPS = [[15, '#1d5c57'], [25, '#3d7f75'], [35, '#77a596'], [45, '#b7c9b4'], [60, '#e3dcc2'], [999, '#efe3d6']]
const TAX_STEPS = [[0, '#2f6f68', 'None'], [1, '#86ad9f', 'Up to 1%'], [1.25, '#d8cfae', '1.01 to 1.25%'], [1.5, '#d6ad7a', '1.26 to 1.5%'], [99, '#a8673f', 'Over 1.5%']]

const commuteColor = hub => ['case', ['<', ['get', 'c_' + hub], 0], '#dfe2dc',
  ['step', ['get', 'c_' + hub], COMMUTE_STEPS[0][1], ...COMMUTE_STEPS.slice(0, -1).flatMap(([t], i) => [t, COMMUTE_STEPS[i + 1][1]])]]
const taxColor = ['case', ['==', ['get', 'eit'], 0], TAX_STEPS[0][1], ['<=', ['get', 'eit'], 1], TAX_STEPS[1][1], ['<=', ['get', 'eit'], 1.25], TAX_STEPS[2][1], ['<=', ['get', 'eit'], 1.5], TAX_STEPS[3][1], TAX_STEPS[4][1]]

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function readUrl() {
  if (typeof window === 'undefined') return {}
  const q = new URLSearchParams(window.location.search)
  const sel = q.get('district') ? { kind: 'district', id: q.get('district') } : q.get('town') ? { kind: 'town', id: q.get('town') } : q.get('county') ? { kind: 'county', id: q.get('county') } : null
  return { mode: MODES.some(m => m.id === q.get('mode')) ? q.get('mode') : null, hub: hubById[q.get('hub')] ? q.get('hub') : null, sel, compare: (q.get('compare') || '').split(',').filter(s => muniBySlug[s]) }
}

/**
 * variant:
 *   'full'  – the /explore page: search, modes, side panel, compare, presentation mode
 *   'hero'  – home page: slow tour of districts around Collegeville, links into /explore
 *   'focus' – district / county pages: zoomed to one area, hover tooltips
 */
export default function MapExplorer({ variant = 'full', focus }) {
  const wrap = useRef(null), el = useRef(null), mapRef = useRef(null), libRef = useRef(null)
  const [region, setRegion] = useState(null)
  const [error, setError] = useState(null)
  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState('districts')
  const [hub, setHub] = useState('center-city')
  const [sel, setSel] = useState(variant === 'full' ? null : focus || null)
  const [hover, setHover] = useState(null)
  const [compare, setCompare] = useState([])
  const urlApplied = useRef(variant !== 'full')
  const [present, setPresent] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [tour, setTour] = useState(null)
  const navigate = useNavigate()

  // ---- load data + map ----
  useEffect(() => {
    let cancelled = false, map
    Promise.all([loadRegion(), import('maplibre-gl'), import('maplibre-gl/dist/maplibre-gl-worker.mjs?url')]).then(([r, lib, worker]) => {
      if (cancelled) return
      const maplibregl = lib.default || lib
      maplibregl.setWorkerUrl?.(worker.default)
      libRef.current = maplibregl
      setRegion(r)
      let usedFallback = false
      map = new maplibregl.Map({
        container: el.current, style: STYLE, bounds: REGION_BOUNDS,
        fitBoundsOptions: { padding: 20 }, attributionControl: { compact: true },
        interactive: variant !== 'hero', cooperativeGestures: variant === 'focus',
        dragRotate: false, pitchWithRotate: false, maxBounds: [[-77.2, 39.2], [-73.8, 41.1]],
      })
      map.touchZoomRotate?.disableRotation()
      mapRef.current = map
      map.on('error', e => {
        if (!usedFallback && !map.isStyleLoaded() && String(e?.error?.message || '').match(/style|fetch|Failed/i)) {
          usedFallback = true; map.setStyle(FALLBACK_STYLE)
        }
      })
      map.on('style.load', () => { addLayers(map, r, variant); setReady(true) })
      if (variant === 'full') map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right')
    }).catch(() => !cancelled && setError('data'))
    return () => { cancelled = true; map?.remove(); mapRef.current = null }
  }, [variant])

  // ---- mode / hub paint ----
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const showTowns = mode !== 'districts'
    map.setPaintProperty('muni-fill', 'fill-color', mode === 'tax' ? taxColor : commuteColor(hub))
    map.setPaintProperty('muni-fill', 'fill-opacity', showTowns ? ['case', ['boolean', ['feature-state', 'hover'], false], 0.9, 0.72] : 0)
    map.setPaintProperty('district-fill', 'fill-opacity', showTowns ? 0 : ['case', ['boolean', ['feature-state', 'hover'], false], 0.42, 0.22])
    map.setPaintProperty('muni-line', 'line-opacity', showTowns ? 0.55 : ['interpolate', ['linear'], ['zoom'], 9, 0, 11, 0.35])
    map.setPaintProperty('district-line', 'line-width', showTowns ? 1.6 : ['interpolate', ['linear'], ['zoom'], 8, 1, 12, 2.2])
    if (map.getLayer('district-label')) map.setLayoutProperty('district-label', 'visibility', showTowns ? 'none' : 'visible')
    if (map.getLayer('town-label')) map.setLayoutProperty('town-label', 'visibility', showTowns ? 'visible' : 'none')
  }, [mode, hub, ready])

  // ---- selection highlight + camera ----
  const fitTo = useCallback((bbox, opts = {}) => {
    const map = mapRef.current
    if (!map || !bbox) return
    const panel = variant === 'full' && window.innerWidth >= 900 ? 400 : 0
    const bottom = variant === 'full' && window.innerWidth < 900 ? Math.round(window.innerHeight * 0.38) : 0
    map.fitBounds([[bbox[0], bbox[1]], [bbox[2], bbox[3]]], { padding: { top: 70, left: 40, right: 40 + panel, bottom: 40 + bottom }, maxZoom: 12.5, duration: prefersReducedMotion() ? 0 : 900, ...opts })
  }, [variant])

  const selected = useMemo(() => {
    if (!region || !sel) return null
    if (sel.kind === 'district') return region.district[sel.id] ? { kind: 'district', p: region.district[sel.id] } : null
    if (sel.kind === 'town') return region.muni[sel.id] ? { kind: 'town', p: region.muni[sel.id] } : null
    if (sel.kind === 'county') return region.county[sel.id] ? { kind: 'county', p: region.county[sel.id] } : null
    return null
  }, [region, sel])

  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const id = selected?.p.id || ''
    map.setFilter('district-selected', ['==', ['get', 'id'], selected?.kind === 'district' ? id : '__'])
    map.setFilter('muni-selected', ['==', ['get', 'id'], selected?.kind === 'town' ? id : '__'])
    map.setFilter('county-selected', ['==', ['get', 'id'], selected?.kind === 'county' ? id : '__'])
    if (selected && variant !== 'hero') fitTo(selected.p.bbox, variant === 'focus' ? { duration: 0 } : {})
    if (variant === 'full' && selected) setSheet(true)
  }, [selected, ready, fitTo, variant])

  // ---- hover + click ----
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || variant === 'hero') return
    const layer = () => (mode === 'districts' ? 'district-fill' : 'muni-fill')
    const src = () => (mode === 'districts' ? 'districts' : 'munis')
    let hovered = null
    const clear = () => { if (hovered) map.setFeatureState(hovered, { hover: false }); hovered = null }
    const onMove = e => {
      const f = map.queryRenderedFeatures(e.point, { layers: [layer()] })[0]
      if (!f) { clear(); setHover(null); map.getCanvas().style.cursor = ''; return }
      const key = { source: src(), id: f.properties.id }
      if (!hovered || hovered.id !== key.id) { clear(); hovered = key; map.setFeatureState(key, { hover: true }) }
      map.getCanvas().style.cursor = 'pointer'
      setHover({ x: e.point.x, y: e.point.y, kind: mode === 'districts' ? 'district' : 'town', id: f.properties.id })
    }
    const onLeave = () => { clear(); setHover(null) }
    const onClick = e => {
      const f = map.queryRenderedFeatures(e.point, { layers: [layer()] })[0]
      if (!f) return
      const kind = mode === 'districts' ? 'district' : 'town'
      if (variant === 'focus') { navigate(kind === 'district' ? `/school-districts/${f.properties.id}` : `/explore?town=${f.properties.id}&mode=${mode}`); return }
      setSel({ kind, id: f.properties.id })
    }
    map.on('mousemove', onMove); map.on('mouseout', onLeave); map.on('click', onClick)
    return () => { map.off('mousemove', onMove); map.off('mouseout', onLeave); map.off('click', onClick); clear() }
  }, [ready, mode, variant, navigate])

  // ---- listing pins ----
  useEffect(() => {
    const map = mapRef.current, maplibregl = libRef.current
    if (!ready || !map || variant === 'hero') return
    const markers = listings.map(l => {
      const node = document.createElement('a')
      node.className = 'map-pin' + (l.sample ? ' map-pin--sample' : '')
      node.href = `/homes/${l.slug}`
      node.setAttribute('aria-label', `${l.street}, ${l.town}, ${formatPrice(l.price)}`)
      node.innerHTML = `<span>${l.price >= 1e6 ? '$' + (l.price / 1e6).toFixed(2) + 'M' : '$' + Math.round(l.price / 1000) + 'K'}</span>`
      node.addEventListener('click', ev => { ev.preventDefault(); navigate(`/homes/${l.slug}`) })
      return new maplibregl.Marker({ element: node, anchor: 'bottom' }).setLngLat([l.lng, l.lat]).addTo(map)
    })
    return () => markers.forEach(m => m.remove())
  }, [ready, variant, navigate])

  // ---- hero tour ----
  useEffect(() => {
    const map = mapRef.current
    if (variant !== 'hero' || !ready || !region || !map) return
    const ids = ['perkiomen-valley-school-district', 'spring-ford-area-school-district', 'methacton-school-district', 'phoenixville-area-school-district', 'north-penn-school-district', 'lower-merion-school-district', 'west-chester-area-school-district', 'central-bucks-school-district', 'great-valley-school-district']
      .filter(id => region.district[id])
    map.fitBounds([[-75.75, 39.9], [-75.05, 40.4]], { padding: 10, duration: 0 })
    let i = 0, timer
    const step = () => {
      const d = region.district[ids[i % ids.length]]
      map.setFilter('district-selected', ['==', ['get', 'id'], d.id])
      setTour(d); i++
      if (!prefersReducedMotion()) timer = setTimeout(step, 3400)
    }
    step()
    return () => clearTimeout(timer)
  }, [variant, ready, region])

  // ---- read shared-link state after hydration, then keep the URL in sync (full) ----
  useEffect(() => {
    if (variant !== 'full') return
    const init = readUrl()
    if (init.mode) setMode(init.mode)
    if (init.hub) setHub(init.hub)
    if (init.sel) setSel(init.sel)
    if (init.compare?.length) setCompare(init.compare)
    urlApplied.current = true
  }, [variant])
  useEffect(() => {
    if (variant !== 'full' || !urlApplied.current) return
    const q = new URLSearchParams()
    if (mode !== 'districts') q.set('mode', mode)
    if (mode === 'commute' && hub !== 'center-city') q.set('hub', hub)
    if (sel) q.set(sel.kind, sel.id)
    if (compare.length) q.set('compare', compare.join(','))
    const s = q.toString()
    window.history.replaceState(null, '', '/explore' + (s ? '?' + s : ''))
  }, [variant, mode, hub, sel, compare])

  // ---- presentation mode ----
  useEffect(() => {
    const onFs = () => { const fs = !!(document.fullscreenElement || document.webkitFullscreenElement); if (!fs) setPresent(false) }
    document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs)
    return () => { document.removeEventListener('fullscreenchange', onFs); document.removeEventListener('webkitfullscreenchange', onFs) }
  }, [])
  useEffect(() => { const t = setTimeout(() => mapRef.current?.resize(), 60); return () => clearTimeout(t) }, [present])
  const togglePresent = () => {
    const node = wrap.current
    if (!present) {
      setPresent(true)
      const req = node.requestFullscreen || node.webkitRequestFullscreen
      req?.call(node).catch?.(() => {})
    } else {
      setPresent(false)
      const exit = document.exitFullscreen || document.webkitExitFullscreen
      if (document.fullscreenElement || document.webkitFullscreenElement) exit?.call(document)
    }
  }

  const choose = item => {
    setSel({ kind: item.kind, id: item.id })
    if (item.kind === 'town' && mode === 'districts') setMode('commute')
  }
  const toggleCompare = id => setCompare(c => c.includes(id) ? c.filter(x => x !== id) : c.length >= 3 ? [...c.slice(1), id] : [...c, id])

  // ---------- render ----------
  if (error) return <MapNotice variant={variant} />

  if (variant === 'hero') {
    return (
      <div className="hero-map">
        <div ref={el} className="hero-map__canvas" aria-hidden="true" />
        {tour && (
          <Link className="hero-map__card" to={`/explore?district=${tour.id}`} aria-live="polite">
            <span className="hero-map__swatch" style={{ background: tour.color }} />
            <strong>{shortDistrict(tour.name)}</strong>
            <span>{tour.towns.length} {tour.towns.length === 1 ? 'town' : 'towns'}, income tax {eitRange(districtBySlug[tour.id])}</span>
            {tour.commute['center-city'] && <span>About {tour.commute['center-city'][2]} min to Center City</span>}
            <em>Open this district on the map</em>
          </Link>
        )}
        {!region && <div className="map-loading">Loading the map…</div>}
      </div>
    )
  }

  return (
    <div ref={wrap} className={`explorer explorer--${variant}${present ? ' is-present' : ''}${sheet ? ' sheet-open' : ''}`}>
      <div ref={el} className="explorer__map" role="application" aria-label="Map of school districts and towns" />
      {!region && <div className="map-loading">Loading the map…</div>}

      {variant === 'full' && (
        <>
          <div className="explorer__top">
            <AreaSearch onChoose={choose} />
            <div className="seg" role="tablist" aria-label="Map layer">
              {MODES.map(m => <button key={m.id} role="tab" aria-selected={mode === m.id} className={mode === m.id ? 'on' : ''} onClick={() => setMode(m.id)}>{m.label}</button>)}
            </div>
            {mode === 'commute' && (
              <label className="hub-select"><Icon name="car" size={18} /><span className="sr-only">Drive time to</span>
                <select value={hub} onChange={e => setHub(e.target.value)}>
                  {hubs.map(h => <option key={h.id} value={h.id}>To {h.name}</option>)}
                </select>
              </label>
            )}
            <button className="icon-btn present-btn" onClick={togglePresent} aria-pressed={present} title={present ? 'Exit presentation mode' : 'Presentation mode: full screen, larger text'}>
              <Icon name={present ? 'shrink' : 'expand'} /><span>{present ? 'Exit' : 'Present'}</span>
            </button>
          </div>

          <Legend mode={mode} hub={hub} />

          <aside className="explorer__panel" aria-label="Area details">
            <button className="sheet-handle" onClick={() => setSheet(s => !s)} aria-expanded={sheet}><span />{sheet ? 'Hide details' : 'Show details'}</button>
            <div className="explorer__panel-body">
              {selected ? (
                <AreaDetails sel={selected} region={region} mode={mode} hub={hub} compare={compare}
                  onPick={choose} onCompare={toggleCompare} onClose={() => setSel(null)} />
              ) : (
                <Intro onPick={choose} />
              )}
            </div>
          </aside>

          {compare.length > 0 && region && <CompareTray ids={compare} region={region} hub={hub} onRemove={toggleCompare} onPick={id => choose({ kind: 'town', id })} />}
        </>
      )}

      {hover && region && (variant === 'focus' || window.matchMedia?.('(hover: hover)').matches) && (
        <div className="map-tip" style={{ left: hover.x, top: hover.y }}>
          {hover.kind === 'district' ? (
            <><strong>{region.district[hover.id]?.name}</strong><span>{region.district[hover.id]?.towns.length} towns</span></>
          ) : (
            <><strong>{region.muni[hover.id]?.name}</strong>
              <span>{mode === 'commute' && region.muni[hover.id]?.['c_' + hub] >= 0 ? `${region.muni[hover.id]['c_' + hub]} min to ${hubById[hub].name}` : `Income tax ${pct(region.muni[hover.id]?.eit ?? 0)}`}</span></>
          )}
        </div>
      )}
    </div>
  )
}

function addLayers(map, r, variant) {
  if (map.getSource('munis')) return
  const firstSymbol = map.getStyle().layers.find(l => l.type === 'symbol')?.id
  const hasGlyphs = !!map.getStyle().glyphs
  map.addSource('counties', { type: 'geojson', data: r.counties, promoteId: 'id' })
  map.addSource('munis', { type: 'geojson', data: r.municipalities, promoteId: 'id' })
  map.addSource('districts', { type: 'geojson', data: r.districts, promoteId: 'id' })
  map.addSource('district-labels', { type: 'geojson', data: r.labels })
  map.addSource('town-labels', { type: 'geojson', data: r.townLabels })

  map.addLayer({ id: 'muni-fill', type: 'fill', source: 'munis', paint: { 'fill-color': commuteColor('center-city'), 'fill-opacity': 0 } }, firstSymbol)
  map.addLayer({ id: 'district-fill', type: 'fill', source: 'districts', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.22 } }, firstSymbol)
  map.addLayer({ id: 'muni-line', type: 'line', source: 'munis', paint: { 'line-color': '#1d2a2c', 'line-width': 0.6, 'line-opacity': 0.3 } }, firstSymbol)
  map.addLayer({ id: 'district-line', type: 'line', source: 'districts', paint: { 'line-color': '#1d2a2c', 'line-width': 1.4, 'line-opacity': 0.7 } }, firstSymbol)
  map.addLayer({ id: 'county-line', type: 'line', source: 'counties', paint: { 'line-color': '#1d2a2c', 'line-width': 2.4, 'line-opacity': 0.85, 'line-dasharray': [3, 1.5] } })
  map.addLayer({ id: 'county-selected', type: 'line', source: 'counties', filter: ['==', ['get', 'id'], '__'], paint: { 'line-color': '#a8823e', 'line-width': 4 } })
  map.addLayer({ id: 'district-selected', type: 'line', source: 'districts', filter: ['==', ['get', 'id'], '__'], paint: { 'line-color': '#a8823e', 'line-width': variant === 'hero' ? 4 : 3.5 } })
  map.addLayer({ id: 'muni-selected', type: 'line', source: 'munis', filter: ['==', ['get', 'id'], '__'], paint: { 'line-color': '#a8823e', 'line-width': 3.5 } })
  if (hasGlyphs && variant !== 'hero') {
    const font = ['Noto Sans Bold']
    map.addLayer({ id: 'district-label', type: 'symbol', source: 'district-labels', minzoom: 8.6,
      layout: { 'text-field': ['get', 'label'], 'text-font': font, 'text-size': ['interpolate', ['linear'], ['zoom'], 9, 11, 12, 15], 'text-max-width': 8, 'text-padding': 4 },
      paint: { 'text-color': '#1d2a2c', 'text-halo-color': 'rgba(255,255,255,.92)', 'text-halo-width': 1.6 } })
    map.addLayer({ id: 'town-label', type: 'symbol', source: 'town-labels', minzoom: 9.6,
      layout: { visibility: 'none', 'text-field': ['get', 'label'], 'text-font': font, 'text-size': ['interpolate', ['linear'], ['zoom'], 10, 10.5, 13, 14], 'text-max-width': 7, 'text-padding': 3 },
      paint: { 'text-color': '#1d2a2c', 'text-halo-color': 'rgba(255,255,255,.9)', 'text-halo-width': 1.5 } })
  }
}

export function AreaSearch({ onChoose, placeholder = 'Search a town, school district or county', autoFocus }) {
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(false)
  const results = useMemo(() => searchAreas(q), [q])
  const pick = item => { onChoose(item); setQ(''); setOpen(false) }
  const kindLabel = { district: 'School district', town: 'Town', county: 'County' }
  return (
    <div className="area-search" role="combobox" aria-expanded={open && results.length > 0} aria-haspopup="listbox" aria-owns="area-search-list">
      <Icon name="search" size={18} />
      <input value={q} autoFocus={autoFocus} placeholder={placeholder} aria-label={placeholder} aria-autocomplete="list" aria-controls="area-search-list"
        onChange={e => { setQ(e.target.value); setActive(0); setOpen(true) }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={e => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, results.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)) }
          if (e.key === 'Enter' && results[active]) { e.preventDefault(); pick(results[active]) }
          if (e.key === 'Escape') setOpen(false)
        }} />
      {open && results.length > 0 && (
        <ul id="area-search-list" role="listbox" className="area-search__list">
          {results.map((r, i) => (
            <li key={r.kind + r.id + r.label} role="option" aria-selected={i === active} className={i === active ? 'on' : ''} onMouseDown={e => { e.preventDefault(); pick(r) }}>
              <span>{r.label}</span><small>{kindLabel[r.kind]}, {r.sub}</small>
            </li>
          ))}
        </ul>
      )}
      {open && q.length > 1 && results.length === 0 && <p className="area-search__none">No town or district matches “{q}”. Try a township name, like Upper Providence.</p>}
    </div>
  )
}

function Legend({ mode, hub }) {
  if (mode === 'districts') return null
  const items = mode === 'commute'
    ? [['#1d5c57', 'Under 15 min'], ['#3d7f75', '15–25'], ['#77a596', '25–35'], ['#b7c9b4', '35–45'], ['#e3dcc2', '45–60'], ['#efe3d6', 'Over an hour']]
    : TAX_STEPS.map(([, c, l]) => [c, l])
  return (
    <div className="legend">
      <p>{mode === 'commute' ? `Typical drive to ${hubById[hub].name}` : `Resident earned income tax, ${areasYear}`}</p>
      <ul>{items.map(([c, l]) => <li key={l}><i style={{ background: c }} />{l}</li>)}</ul>
    </div>
  )
}

function Intro({ onPick }) {
  const featured = ['perkiomen-valley-school-district', 'spring-ford-area-school-district', 'methacton-school-district', 'north-penn-school-district', 'lower-merion-school-district', 'downingtown-area-school-district']
  return (
    <div className="intro">
      <h1>Find the area before the house</h1>
      <p>Tap any school district to see the towns it covers, local income tax and drive times. Switch to <strong>Commute</strong> to color every town by its drive to work, or <strong>Income tax</strong> to compare rates.</p>
      <h2>Start with a district buyers ask about</h2>
      <div className="chip-list">
        {featured.filter(id => districtBySlug[id]).map(id => <button key={id} className="pill" onClick={() => onPick({ kind: 'district', id })}>{shortDistrict(districtBySlug[id].name)}</button>)}
      </div>
      <h2>Or jump to a county</h2>
      <div className="chip-list">
        {counties.map(c => <button key={c.slug} className="pill pill--line" onClick={() => onPick({ kind: 'county', id: c.slug })}>{c.name}</button>)}
      </div>
      <p className="intro__note">Using this with a client? <strong>Present</strong> goes full screen with bigger text, and <strong>Compare</strong> lines up to three towns side by side.</p>
    </div>
  )
}

function CommuteBars({ times, highlight }) {
  const max = Math.max(60, ...hubs.map(h => (times[h.id] ? (Array.isArray(times[h.id]) ? times[h.id][2] ?? times[h.id][0] : times[h.id]) : 0)))
  return (
    <ul className="bars">
      {hubs.map(h => {
        const t = times[h.id]
        if (!t) return null
        const v = typeof t === 'number' ? t : t.length === 3 ? t[2] : t[0]
        return (
          <li key={h.id} className={highlight === h.id ? 'on' : ''}>
            <span className="bars__label">{h.name}</span>
            <span className="bars__track"><span style={{ width: `${Math.min(100, (v / max) * 100)}%` }} /></span>
            <span className="bars__val">{t.length === 3 && t[0] !== t[1] ? `${t[0]}–${t[1]}` : v} min</span>
          </li>
        )
      })}
    </ul>
  )
}

function AreaDetails({ sel, region, mode, hub, compare, onPick, onCompare, onClose }) {
  const { kind, p } = sel
  const ask = encodeURIComponent
  if (kind === 'county') {
    const c = countyBySlug[p.id]
    return (
      <div className="details">
        <button className="details__close" onClick={onClose} aria-label="Close details"><Icon name="close" size={18} /></button>
        <p className="details__kind">County</p>
        <h2>{c.name}</h2>
        <p>{c.municipalities} municipalities and {c.districts.length} school {c.districts.length === 1 ? 'district' : 'districts'}. County seat: {c.seat}.</p>
        <h3>School districts</h3>
        <div className="chip-list">{c.districts.map(id => <button key={id} className="pill pill--line" onClick={() => onPick({ kind: 'district', id })}>{shortDistrict(districtBySlug[id].name)}</button>)}</div>
        <Link className="btn btn--line btn--block" to={`/areas/${c.slug}`}>Read the {c.name} guide</Link>
      </div>
    )
  }
  if (kind === 'district') {
    const d = districtBySlug[p.id]
    return (
      <div className="details">
        <button className="details__close" onClick={onClose} aria-label="Close details"><Icon name="close" size={18} /></button>
        <p className="details__kind"><span className="swatch" style={{ background: p.color }} />School district</p>
        <h2>{d.name}</h2>
        <dl className="facts">
          <div><dt>County</dt><dd>{d.counties.map(c => countyBySlug[c].name).join(', ')}</dd></div>
          <div><dt>Income tax</dt><dd>{eitRange(d)}</dd></div>
          <div><dt>Towns</dt><dd>{d.municipalities.length}</dd></div>
        </dl>
        <h3>Towns in this district</h3>
        <div className="chip-list">{d.municipalities.map(id => <button key={id} className="pill pill--line" onClick={() => onPick({ kind: 'town', id })}>{muniBySlug[id].name}</button>)}</div>
        {p.commute && <><h3>Typical drive from towns in the district</h3><CommuteBars times={p.commute} highlight={mode === 'commute' ? hub : null} /></>}
        <div className="details__actions">
          <a className="btn btn--teal btn--block" href={`/contact?about=${ask(d.name)}`}>Ask Janet about homes here</a>
          <Link className="btn btn--line btn--block" to={`/school-districts/${d.slug}`}>District guide</Link>
        </div>
      </div>
    )
  }
  const m = muniBySlug[p.id]
  const times = region.commutes[p.id] || {}
  const inCompare = compare.includes(p.id)
  return (
    <div className="details">
      <button className="details__close" onClick={onClose} aria-label="Close details"><Icon name="close" size={18} /></button>
      <p className="details__kind">{m.type === 'township' ? 'Township' : m.type === 'borough' ? 'Borough' : 'City'} in {countyBySlug[m.county].name}</p>
      <h2>{m.name}</h2>
      <dl className="facts">
        <div><dt>School district</dt><dd>{m.districts.map((id, i) => <React.Fragment key={id}>{i > 0 && ' or '}<button className="linklike" onClick={() => onPick({ kind: 'district', id })}>{shortDistrict(districtBySlug[id].name)}</button></React.Fragment>)}{m.districts.length > 1 && <small>Split township: depends on the street</small>}</dd></div>
        <div><dt>Income tax</dt><dd>{pct(m.eit)}{m.eit > 0 && <small>{pct(m.eitMunicipal)} town, {pct(m.eitSchool)} school</small>}</dd></div>
      </dl>
      {Object.keys(times).length > 0 && <><h3>Typical drive</h3><CommuteBars times={Object.fromEntries(Object.entries(times).map(([k, v]) => [k, [v[0]]]))} highlight={mode === 'commute' ? hub : null} /></>}
      <div className="details__actions">
        <button className={'btn btn--block ' + (inCompare ? 'btn--ink' : 'btn--line')} onClick={() => onCompare(p.id)}>
          <Icon name={inCompare ? 'check' : 'plus'} size={18} />{inCompare ? 'In comparison' : 'Compare this town'}
        </button>
        <a className="btn btn--teal btn--block" href={`/contact?about=${ask(m.name + ', ' + countyBySlug[m.county].name)}`}>Ask Janet about homes here</a>
        {agent.idxSearchUrl && <a className="btn btn--line btn--block" href={agent.idxSearchUrl} target="_blank" rel="noopener">Search homes for sale</a>}
      </div>
    </div>
  )
}

function CompareTray({ ids, region, hub, onRemove, onPick }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={'compare' + (open ? ' compare--open' : '')}>
      <div className="compare__bar">
        <strong>Compare</strong>
        {ids.map(id => (
          <span key={id} className="compare__chip"><button className="linklike" onClick={() => onPick(id)}>{muniBySlug[id].name}</button>
            <button onClick={() => onRemove(id)} aria-label={`Remove ${muniBySlug[id].name}`}><Icon name="close" size={14} /></button></span>
        ))}
        <button className="btn btn--ink btn--sm" onClick={() => setOpen(o => !o)} disabled={ids.length < 2} title={ids.length < 2 ? 'Add another town to compare' : ''}>{open ? 'Hide table' : 'Side by side'}</button>
      </div>
      {open && (
        <div className="compare__table-wrap">
          <table className="compare__table">
            <thead><tr><th scope="col"><span className="sr-only">Measure</span></th>{ids.map(id => <th key={id} scope="col">{muniBySlug[id].name}</th>)}</tr></thead>
            <tbody>
              <tr><th scope="row">County</th>{ids.map(id => <td key={id}>{countyBySlug[muniBySlug[id].county].name}</td>)}</tr>
              <tr><th scope="row">School district</th>{ids.map(id => <td key={id}>{muniBySlug[id].districts.map(d => shortDistrict(districtBySlug[d].name)).join(' or ')}</td>)}</tr>
              <tr><th scope="row">Income tax</th>{ids.map(id => <td key={id}>{pct(muniBySlug[id].eit)}</td>)}</tr>
              {hubs.map(h => (
                <tr key={h.id} className={h.id === hub ? 'on' : ''}><th scope="row">Drive to {h.name}</th>
                  {ids.map(id => { const t = region.commutes[id]?.[h.id]; return <td key={id}>{t ? `${t[0]} min` : 'n/a'}</td> })}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function MapNotice({ variant }) {
  useEffect(() => { console.warn('[map] /data/region.json is missing. Run `npm run data` and redeploy.') }, [])
  return (
    <div className={`map-notice map-notice--${variant}`}>
      <p><strong>The map couldn’t load right now.</strong></p>
      <p>Every school district, town and tax rate is also listed on the district pages.</p>
      <Link className="btn btn--teal btn--sm" to="/school-districts">Browse school districts</Link>
    </div>
  )
}
