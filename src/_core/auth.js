import { verifyJWT } from './crypto.js'
import { ERRORS } from './errors.js'

const ROLES = { user: 0, mod: 1, admin: 2, owner: 3 }

const getToken = (request) => {
  const auth = request.headers.get('Authorization') || ''
  return auth.startsWith('Bearer ') ? auth.slice(7) : null
}

const authenticate = async (request, env, minRole = 'user') => {
  const token = getToken(request)
  if (!token) return { error: ERRORS.UNAUTHORIZED() }

  const payload = await verifyJWT(token, env.JWT_SECRET)
  if (!payload) return { error: ERRORS.UNAUTHORIZED() }

  if (payload.banned) return { error: ERRORS.FORBIDDEN() }

  if (ROLES[payload.role] < ROLES[minRole]) return { error: ERRORS.FORBIDDEN() }

  return { user: payload }
}

export const requireAuth = async (request, env) => authenticate(request, env, 'user')
export const requireMod = async (request, env) => authenticate(request, env, 'mod')
export const requireAdmin = async (request, env) => authenticate(request, env, 'admin')
export const requireOwner = async (request, env) => authenticate(request, env, 'owner')