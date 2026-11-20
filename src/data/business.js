// Single source of truth for Janet's details. Every page, the structured data,
// sitemap and llms.txt read from here.
export const SITE_URL = 'https://www.janetmccready.com' // TODO: confirm the final domain before launch

export const agent = {
  name: 'Janet McCready',
  title: 'Realtor and Mortgage Loan Originator',
  brokerage: 'Realty ONE Group Restore',
  licenseLabel: 'PA real estate license',
  license: 'RS367429',
  // TODO before launch: fill in her NMLS ID and the lender she originates through.
  // Until both are set, the mortgage pages show a visible "details pending" notice.
  nmls: '',
  lender: '',
  phone: '(484) 437-7287',
  phoneHref: 'tel:+14844377287',
  smsHref: 'sms:+14844377287',
  email: 'janetmccready.realtor@gmail.com',
  formEmail: 'janetmccready.realtor@gmail.com',
  street: '1610 West Main Street, Suite 301',
  city: 'Collegeville',
  region: 'PA',
  zip: '19426',
  geo: { lat: 40.1854, lng: -75.4605 },
  hours: 'Open daily until 8 PM',
  facebook: '', // TODO: paste her Facebook page URL
  linkedin: '', // TODO: paste her LinkedIn URL
  googleReviewsUrl: 'https://www.google.com/search?q=Janet+McCready+Realtor+Collegeville',
  rating: { value: 5.0, count: 32 },
  photo: '/images/janet-mccready.webp',
  // Where the "Search all homes" buttons go. Replace with the IDX search URL
  // once her IDX feed is live (see README → "Connecting MLS listings").
  idxSearchUrl: '',
}

export const mapsUrl = 'https://www.google.com/maps/search/?api=1&query=' +
  encodeURIComponent(`Janet McCready Realtor, ${agent.street}, ${agent.city}, ${agent.region} ${agent.zip}`)
