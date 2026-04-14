import { addCORSHeaders } from './cors.js'
import { incrementLimit } from './limits.js'
import { ERRORS } from './errors.js'

// Feature route'ları buraya eklenir
import { authRoutes } from '../features/auth/__shared.js'
// Yeni feature eklenince: import { featureRoutes } from '../features/feature/__shared.js'

const routes = [
  ...authRoutes,
  // Yeni feature route'ları buraya eklenir
]

export const router = async (request, env, ctx) => {
  await incrementLimit(env, 'worker_requests')

  const url = new URL(request.url)
  const method = request.method
  const path = url.pathname

  for (const route of routes) {
    if (route.method !== method) continue

    const match = matchPath(route.path, path)
    if (!match) continue

    try {
      request.params = match
      request.query = Object.fromEntries(url.searchParams)
      const response = await route.handler(request, env, ctx)
      return addCORSHeaders(response, request, env)
    } catch (e) {
      console.error(`[${method}] ${path}`, e)
      return addCORSHeaders(ERRORS.SERVER_ERROR(), request, env)
    }
  }

  return addCORSHeaders(ERRORS.NOT_FOUND(), request, env)
}

// /users/:id → { id: "123" } şeklinde parse eder
const matchPath = (pattern, path) => {
  const patternParts = pattern.split('/')
  const pathParts = path.split('/')
  if (patternParts.length !== pathParts.length) return null

  const params = {}
  for (let i = 0; i < patternParts.length; i++) {
    if (patternParts[i].startsWith(':')) {
      params[patternParts[i].slice(1)] = pathParts[i]
    } else if (patternParts[i] !== pathParts[i]) {
      return null
    }
  }
  return params
}