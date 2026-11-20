import React from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import App from './App.jsx'
export { getMeta, staticRoutes, sitemapRoutes } from './seo/meta.js'
export { agent, SITE_URL } from './data/business.js'
export { counties, districts, municipalities, muniBySlug, countyBySlug, eitRange, areasYear } from './lib/areas.js'
export { generalFaqs } from './data/content.js'
export { listings } from './data/listings.js'

export function render(url) {
  return renderToString(<StaticRouter location={url}><App /></StaticRouter>)
}
