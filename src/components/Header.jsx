import React, { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { agent } from '../data/business.js'
import Icon from './Icon.jsx'

export const nav = [
  ['/explore', 'Explore the map'],
  ['/homes', 'Homes'],
  ['/school-districts', 'School districts'],
  ['/sell', 'Sell'],
  ['/mortgage', 'Mortgage'],
  ['/about', 'About Janet'],
]

export function Wordmark({ light }) {
  return (
    <Link to="/" className={'wordmark' + (light ? ' wordmark--light' : '')} aria-label="Janet McCready, Realtor, home">
      <span className="wordmark__name">Janet McCready</span>
      <span className="wordmark__firm">Realtor with Realty ONE Group Restore</span>
    </Link>
  )
}

export default function Header({ compact }) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : ''
  }, [open])
  return (
    <header className={'site-header' + (compact ? ' site-header--compact' : '')}>
      <div className="site-header__inner">
        <Wordmark />
        <nav className="site-nav" aria-label="Main">
          {nav.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
        </nav>
        <a className="btn btn--ink btn--sm site-header__call" href={agent.phoneHref}><Icon name="phone" size={16} />{agent.phone}</a>
        <button className="menu-btn" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(o => !o)}>
          <Icon name={open ? 'close' : 'menu'} size={24} /><span className="sr-only">Menu</span>
        </button>
      </div>
      {open && (
        <div className="mobile-menu" id="mobile-menu">
          <nav aria-label="Mobile">
            {[['/', 'Home'], ...nav, ['/buy', 'Buying a home'], ['/reviews', 'Reviews'], ['/contact', 'Contact']].map(([to, label]) => <NavLink key={to} to={to} end>{label}</NavLink>)}
          </nav>
          <div className="mobile-menu__actions">
            <a className="btn btn--teal" href={agent.phoneHref}><Icon name="phone" size={18} />Call {agent.phone}</a>
            <a className="btn btn--line" href={agent.smsHref}><Icon name="sms" size={18} />Text Janet</a>
          </div>
        </div>
      )}
    </header>
  )
}
