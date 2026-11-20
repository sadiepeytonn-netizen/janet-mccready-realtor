import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import { agent } from '../data/business.js'
import { ContactForm } from './Forms.jsx'
import Icon from './Icon.jsx'

// Shows once per visit when a desktop visitor moves to leave, or after a
// mobile visitor has scrolled a while and then quickly scrolls back up.
export default function ExitIntent() {
  const [show, setShow] = useState(false)
  const { pathname } = useLocation()
  const off = pathname.replace(/\/+$/, '') === '/explore' // never interrupt the map (Janet uses it with clients)

  useEffect(() => {
    if (off) return
    const seen = () => { try { return sessionStorage.getItem('jm_exit') === '1' || sessionStorage.getItem('jm_lead') === '1' } catch { return true } }
    if (seen()) return
    const armedAt = Date.now() + 8000
    const fire = () => {
      if (Date.now() < armedAt || seen()) return
      try { sessionStorage.setItem('jm_exit', '1') } catch {}
      setShow(true); cleanup()
    }
    const onOut = e => { if (!e.relatedTarget && e.clientY <= 4) fire() }
    let maxY = 0, lastY = 0, lastT = 0
    const onScroll = () => {
      const y = window.scrollY, t = performance.now()
      maxY = Math.max(maxY, y)
      if (maxY > 1600 && lastY - y > 140 && t - lastT < 260 && window.innerWidth < 900) fire()
      lastY = y; lastT = t
    }
    document.addEventListener('mouseout', onOut)
    window.addEventListener('scroll', onScroll, { passive: true })
    function cleanup() { document.removeEventListener('mouseout', onOut); window.removeEventListener('scroll', onScroll) }
    return cleanup
  }, [off])

  useEffect(() => {
    if (!show) return
    const onKey = e => e.key === 'Escape' && setShow(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [show])

  return (
    <AnimatePresence>
      {show && (
        <motion.div className="exit" role="dialog" aria-modal="true" aria-labelledby="exit-title"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="exit__backdrop" onClick={() => setShow(false)} />
          <motion.div className="exit__card" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0 }}
            transition={{ type: 'spring', damping: 26, stiffness: 280 }}>
            <button className="exit__close" onClick={() => setShow(false)} aria-label="Close"><Icon name="close" /></button>
            <div className="exit__head">
              <img src={agent.photo} alt="" width="64" height="64" />
              <div>
                <h2 id="exit-title">Before you go, want a short list of towns that fit?</h2>
                <p>Tell Janet your budget, commute and must-haves. She’ll send back the school districts and towns worth touring, with homes that match.</p>
              </div>
            </div>
            <ContactForm compact source="Leaving-site popup" intent={false} />
            <div className="exit__alt">
              <a href={agent.phoneHref}><Icon name="phone" size={16} />Call</a>
              <a href={agent.smsHref}><Icon name="sms" size={16} />Text</a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
