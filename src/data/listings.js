// Janet's featured listings. These show on the home page, the Homes page and
// as pins on the map. Until her real listings are added, the three entries
// below are SAMPLES: they render with a visible "Sample listing" tag, carry
// noindex, and are left out of the sitemap. Delete them (or set sample: false
// on real ones) when real listings go in.
//
// To add a listing: copy one block, give it a unique slug, set lat/lng
// (right-click the house in Google Maps to copy them) and put photos in
// /public/images/listings/.
export const listings = [
  {
    slug: 'sample-colonial-collegeville',
    sample: true,
    status: 'For sale',
    price: 649000,
    street: '000 Sample Lane',
    town: 'Collegeville',
    municipality: 'upper-providence-township-montco',
    zip: '19426',
    beds: 4, baths: 2.5, sqft: 2850, lot: '0.46 acres', year: 2004,
    lat: 40.171, lng: -75.488,
    mls: '',
    blurb: 'Sample entry showing how a featured home looks. Center-hall colonial layout, finished lower level and a fenced yard backing to open space.',
    features: ['Finished basement', 'Two-car garage', 'Fenced yard', 'Gas heat'],
    photos: [],
  },
  {
    slug: 'sample-twin-phoenixville',
    sample: true,
    status: 'For sale',
    price: 415000,
    street: '000 Example Street',
    town: 'Phoenixville',
    municipality: 'phoenixville-borough-chester-county',
    zip: '19460',
    beds: 3, baths: 1.5, sqft: 1640, lot: '0.12 acres', year: 1925,
    lat: 40.131, lng: -75.515,
    mls: '',
    blurb: 'Sample entry. Walkable twin a few blocks from Bridge Street with original woodwork, a deep front porch and a detached garage.',
    features: ['Front porch', 'Walk to downtown', 'Detached garage'],
    photos: [],
  },
  {
    slug: 'sample-townhome-blue-bell',
    sample: true,
    status: 'Coming soon',
    price: 525000,
    street: '000 Placeholder Court',
    town: 'Blue Bell',
    municipality: 'whitpain-township-montco',
    zip: '19422',
    beds: 3, baths: 2.5, sqft: 2210, lot: 'HOA common grounds', year: 2012,
    lat: 40.152, lng: -75.282,
    mls: '',
    blurb: 'Sample entry. End-unit townhome with a first-floor primary suite and quick access to the Blue Route and Turnpike.',
    features: ['End unit', 'First-floor primary suite', 'HOA lawn care'],
    photos: [],
  },
]

export const liveListings = listings.filter(l => !l.sample)
export const listingBySlug = Object.fromEntries(listings.map(l => [l.slug, l]))
export const formatPrice = n => '$' + n.toLocaleString('en-US')
