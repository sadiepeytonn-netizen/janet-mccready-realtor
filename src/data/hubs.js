// Job centers used for commute times. Drive times are typical off-peak
// driving times from each town's center (OSRM / OpenStreetMap), not rush hour.
export const hubs = [
  { id: 'center-city', name: 'Center City', detail: 'Philadelphia City Hall', lng: -75.1636, lat: 39.9526 },
  { id: 'university-city', name: 'University City', detail: 'Penn, Drexel and CHOP', lng: -75.1932, lat: 39.9522 },
  { id: 'king-of-prussia', name: 'King of Prussia', detail: 'Mall and First Avenue offices', lng: -75.3896, lat: 40.0893 },
  { id: 'conshohocken', name: 'Conshohocken', detail: 'Office district by the river', lng: -75.3017, lat: 40.079 },
  { id: 'malvern', name: 'Malvern', detail: 'Great Valley corporate center', lng: -75.537, lat: 40.063 },
  { id: 'fort-washington', name: 'Fort Washington', detail: 'Office park off the Turnpike', lng: -75.2089, lat: 40.1418 },
  { id: 'phl-airport', name: 'PHL Airport', detail: 'Philadelphia International', lng: -75.2424, lat: 39.8744 },
]
export const hubById = Object.fromEntries(hubs.map(h => [h.id, h]))
