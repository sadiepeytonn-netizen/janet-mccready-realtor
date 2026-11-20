import React, { useState } from 'react'
import { agent } from '../data/business.js'
import Icon from './Icon.jsx'

// Sends to Janet's inbox through FormSubmit (no server needed). The first
// submission after launch triggers a one-time "Activate form" email.
const ENDPOINT = `https://formsubmit.co/ajax/${agent.formEmail}`

export function markLead() { try { sessionStorage.setItem('jm_lead', '1') } catch {} }

function useSubmit(subject, source) {
  const [state, setState] = useState('idle')
  async function onSubmit(e) {
    e.preventDefault()
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form))
    if (data._honey) return
    setState('sending')
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...data, _subject: `${subject} (${source})`, _template: 'table', 'Sent from': window.location.href }),
      })
      if (!res.ok) throw new Error()
      setState('sent'); markLead(); form.reset()
    } catch { setState('error') }
  }
  return [state, onSubmit]
}

function Status({ state, sentText }) {
  if (state === 'sent') return <p className="form__ok" role="status"><Icon name="check" size={18} />{sentText}</p>
  if (state === 'error') return <p className="form__err" role="alert">That didn’t go through. Call or text Janet at <a href={agent.phoneHref}>{agent.phone}</a>, or try again.</p>
  return null
}

const Honey = () => <input type="text" name="_honey" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />

export function ContactForm({ source = 'Website', compact, defaultMessage = '', intent = true }) {
  const [state, onSubmit] = useSubmit('New website inquiry', source)
  return (
    <form className={'form' + (compact ? ' form--compact' : '')} onSubmit={onSubmit}>
      <Honey />
      <div className="form__row">
        <label>Name<input name="name" required autoComplete="name" /></label>
        <label>Phone<input name="phone" type="tel" autoComplete="tel" required /></label>
      </div>
      <label>Email<input name="email" type="email" autoComplete="email" /></label>
      {intent && (
        <fieldset className="chips">
          <legend>I’m looking to</legend>
          {['Buy', 'Sell', 'Buy and sell', 'Rent', 'Get pre-approved'].map((v, i) => (
            <label key={v} className="chip"><input type="radio" name="intent" value={v} defaultChecked={i === 0} /><span>{v}</span></label>
          ))}
        </fieldset>
      )}
      <label>Anything Janet should know?<textarea name="message" rows={compact ? 2 : 4} defaultValue={defaultMessage} placeholder="Towns or school districts you like, timing, budget…" /></label>
      <button className="btn btn--teal btn--block" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send to Janet'}</button>
      <Status state={state} sentText="Sent. Janet will reach out today, usually within the hour." />
    </form>
  )
}

export function HomeValueForm({ source = 'Home value page' }) {
  const [state, onSubmit] = useSubmit('Home value request', source)
  return (
    <form className="form" onSubmit={onSubmit}>
      <Honey />
      <label>Property address<input name="address" required autoComplete="street-address" placeholder="Street, town" /></label>
      <div className="form__row">
        <label>Bedrooms<select name="beds" defaultValue="3"><option>1</option><option>2</option><option>3</option><option>4</option><option>5+</option></select></label>
        <label>Bathrooms<select name="baths" defaultValue="2"><option>1</option><option>1.5</option><option>2</option><option>2.5</option><option>3+</option></select></label>
      </div>
      <label>When might you sell?<select name="timing" defaultValue="In the next 6 months"><option>As soon as possible</option><option>In the next 6 months</option><option>In 6 to 12 months</option><option>Just curious</option></select></label>
      <div className="form__row">
        <label>Name<input name="name" required autoComplete="name" /></label>
        <label>Phone<input name="phone" type="tel" required autoComplete="tel" /></label>
      </div>
      <label>Email<input name="email" type="email" autoComplete="email" /></label>
      <button className="btn btn--teal btn--block" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Request my home value'}</button>
      <Status state={state} sentText="Requested. Janet will send your home value review within one business day." />
    </form>
  )
}

export function PreApprovalForm({ source = 'Mortgage page' }) {
  const [state, onSubmit] = useSubmit('Pre-approval request', source)
  return (
    <form className="form" onSubmit={onSubmit}>
      <Honey />
      <div className="form__row">
        <label>Name<input name="name" required autoComplete="name" /></label>
        <label>Phone<input name="phone" type="tel" required autoComplete="tel" /></label>
      </div>
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <div className="form__row">
        <label>Target price<select name="price" defaultValue="$400k–$600k"><option>Under $300k</option><option>$300k–$400k</option><option>$400k–$600k</option><option>$600k–$850k</option><option>$850k+</option></select></label>
        <label>First-time buyer?<select name="first_time" defaultValue="Yes"><option>Yes</option><option>No</option></select></label>
      </div>
      <label>Home to sell first?<select name="selling" defaultValue="No"><option>No</option><option>Yes</option><option>Not sure</option></select></label>
      <p className="form__note">Please don’t send your Social Security number or bank details here. Janet will collect those securely when you apply.</p>
      <button className="btn btn--teal btn--block" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Start my pre-approval'}</button>
      <Status state={state} sentText="Received. Janet will call to talk through loan options." />
    </form>
  )
}
