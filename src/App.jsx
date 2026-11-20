import React, { useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import '@fontsource-variable/newsreader/opsz.css'
import '@fontsource-variable/familjen-grotesk'
import './styles.css'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import ExitIntent from './components/ExitIntent.jsx'
import { getMeta } from './seo/meta.js'
import Home from './pages/Home.jsx'
import Explore from './pages/Explore.jsx'
import Homes, { ListingPage } from './pages/Homes.jsx'
import { SchoolDistricts, DistrictPage } from './pages/Districts.jsx'
import { Areas, CountyPage } from './pages/Areas.jsx'
import { Buy, Sell } from './pages/BuySell.jsx'
import Mortgage from './pages/Mortgage.jsx'
import { About, Reviews, Faq, Contact, NotFound } from './pages/Info.jsx'

function useHead() {
  const { pathname } = useLocation()
  useEffect(() => {
    const m = getMeta(pathname)
    document.title = m.title
    const set = (sel, attr, val) => {
      let el = document.head.querySelector(sel)
      if (!val) { el?.remove(); return }
      if (!el) {
        const [, tag, k, v] = sel.match(/^(\w+)\[(\w+(?:-\w+)?)="([^"]+)"\]$/)
        el = document.createElement(tag); el.setAttribute(k, v); document.head.appendChild(el)
      }
      el.setAttribute(attr, val)
    }
    set('meta[name="description"]', 'content', m.description)
    set('meta[name="robots"]', 'content', m.robots)
    set('link[rel="canonical"]', 'href', m.canonical)
    set('meta[property="og:title"]', 'content', m.title)
    set('meta[property="og:description"]', 'content', m.description)
    set('meta[property="og:url"]', 'content', m.canonical)
    let ld = document.getElementById('ld-json')
    if (m.schema) {
      if (!ld) { ld = document.createElement('script'); ld.type = 'application/ld+json'; ld.id = 'ld-json'; document.head.appendChild(ld) }
      ld.textContent = JSON.stringify(m.schema)
    } else ld?.remove()
  }, [pathname])
}

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

export default function App() {
  useHead()
  const { pathname } = useLocation()
  const bare = pathname.replace(/\/+$/, '') === '/explore'
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <ScrollTop />
      <Header compact={bare} />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/homes" element={<Homes />} />
          <Route path="/homes/:slug" element={<ListingPage />} />
          <Route path="/school-districts" element={<SchoolDistricts />} />
          <Route path="/school-districts/:slug" element={<DistrictPage />} />
          <Route path="/areas" element={<Areas />} />
          <Route path="/areas/:slug" element={<CountyPage />} />
          <Route path="/buy" element={<Buy />} />
          <Route path="/sell" element={<Sell />} />
          <Route path="/mortgage" element={<Mortgage />} />
          <Route path="/about" element={<About />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!bare && <Footer />}
      <ExitIntent />
    </>
  )
}
