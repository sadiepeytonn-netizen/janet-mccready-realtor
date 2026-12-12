// Sends a form submission to the ReviewSend lead service, which emails it to
// the business through Resend. No activation email or setup needed by the owner.
const ENDPOINT = 'https://reviewsend-leads.vercel.app/api/lead'
const loadedAt = Date.now()

export async function sendLead(site, fields, { subject, source } = {}) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...fields,
      site,
      subject,
      source,
      page: typeof window !== 'undefined' ? window.location.href : '',
      _t: loadedAt,
    }),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || !json.ok) throw new Error(json.error || 'Send failed')
}
