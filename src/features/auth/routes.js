import { requireAuth } from '../../_core/auth.js'
import { rateLimit } from '../../_core/rateLimit.js'
import { ok, ERRORS } from '../../_core/errors.js'
import { validate, sanitizeObject } from '../../_core/validator.js'
import { audit, ACTIONS } from '../../_core/audit.js'
import { hashToken } from '../../_core/crypto.js'
import {
  findUserByEmail,
  findUserByUsername,
  createUser,
  validatePassword,
  createSession,
  rotateSession,
  deleteSession,
  findSession,
  upsertPresence,
  deletePresence,
  findUserById
} from './queries.js'

// POST /auth/register
export const register = async (request, env) => {
  const limited = await rateLimit(env, request.headers.get('CF-Connecting-IP') || 'anon', 'register', { limit: 5, windowSeconds: 60 })
  if (limited) return limited

  const body = await request.json().catch(() => ({}))
  const data = sanitizeObject(body)

  const error = validate(data, {
    username: { required: true, type: 'string', minLength: 3, maxLength: 32 },
    email:    { required: true, type: 'string', maxLength: 128 },
    password: { required: true, type: 'string', minLength: 8, maxLength: 128 },
  })
  if (error) return ERRORS.VALIDATION(error)

  const existingEmail = await findUserByEmail(env.DB, data.email)
  if (existingEmail) return ERRORS.VALIDATION('Bu email zaten kullanımda.')

  const existingUsername = await findUserByUsername(env.DB, data.username)
  if (existingUsername) return ERRORS.VALIDATION('Bu kullanıcı adı zaten kullanımda.')

  const user = await createUser(env.DB, data)
  const { accessToken, refreshToken } = await createSession(env.DB, user.id, env)

  await audit(env, { actor: user.id, action: ACTIONS.REGISTER, targetType: 'user', targetId: user.id })

  return new Response(JSON.stringify({ ok: true, data: { user, accessToken } }), {
    status: 201,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': `refresh_token=${refreshToken}; HttpOnly; Secure; SameSite=Strict; Path=/auth/refresh; Max-Age=${7 * 24 * 60 * 60}`
    }
  })
}

// POST /auth/login
export const login = async (request, env) => {
  const limited = await rateLimit(env, request.headers.get('CF-Connecting-IP') || 'anon', 'login', { limit: 10, windowSeconds: 60 })
  if (limited) return limited

  const body = await request.json().catch(() => ({}))
  const data = sanitizeObject(body)

  const error = validate(data, {
    email:    { required: true, type: 'string' },
    password: { required: true, type: 'string' },
  })
  if (error) return ERRORS.VALIDATION(error)

  const user = await findUserByEmail(env.DB, data.email)
  if (!user) return ERRORS.VALIDATION('Email veya şifre hatalı.')

  const valid = await validatePassword(data.password, user.password_hash)
  if (!valid) return ERRORS.VALIDATION('Email veya şifre hatalı.')

  if (user.banned) {
    const until = user.banned_until ? ` Bitiş: ${user.banned_until}` : ''
    return ERRORS.FORBIDDEN(`Hesabın banlandı.${until}`)
  }

  const { accessToken, refreshToken } = await createSession(env.DB, user.id, env)

  await audit(env, { actor: user.id, action: ACTIONS.LOGIN, targetType: 'user', targetId: user.id })

  const { password_hash, ...safeUser } = user

  return new Response(JSON.stringify({ ok: true, data: { user: safeUser, accessToken } }), {
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': `refresh_token=${refreshToken}; HttpOnly; Secure; SameSite=Strict; Path=/auth/refresh; Max-Age=${7 * 24 * 60 * 60}`
    }
  })
}

// POST /auth/refresh
export const refresh = async (request, env) => {
  const cookie = request.headers.get('Cookie') || ''
  const match = cookie.match(/refresh_token=([^;]+)/)
  if (!match) return ERRORS.UNAUTHORIZED()

  const rawToken = match[1]
  const tokenHash = await hashToken(rawToken)

  const session = await findSession(env.DB, tokenHash)
  if (!session) return ERRORS.UNAUTHORIZED()

  if (session.banned) return ERRORS.FORBIDDEN('Hesabın banlandı.')

  const { accessToken, refreshToken } = await rotateSession(env.DB, tokenHash, session.user_id, env)

  const user = await findUserById(env.DB, session.user_id)

  return new Response(JSON.stringify({ ok: true, data: { user, accessToken } }), {
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': `refresh_token=${refreshToken}; HttpOnly; Secure; SameSite=Strict; Path=/auth/refresh; Max-Age=${7 * 24 * 60 * 60}`
    }
  })
}

// POST /auth/logout
export const logout = async (request, env) => {
  const { user, error } = await requireAuth(request, env)
  if (error) return error

  const cookie = request.headers.get('Cookie') || ''
  const match = cookie.match(/refresh_token=([^;]+)/)

  if (match) {
    const tokenHash = await hashToken(match[1])
    await deleteSession(env.DB, tokenHash)
  }

  await deletePresence(env.DB, user.sub)
  await audit(env, { actor: user.sub, action: ACTIONS.LOGOUT, targetType: 'user', targetId: user.sub })

  return new Response(JSON.stringify({ ok: true, data: null }), {
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': 'refresh_token=; HttpOnly; Secure; SameSite=Strict; Path=/auth/refresh; Max-Age=0'
    }
  })
}

// POST /auth/heartbeat
export const heartbeat = async (request, env) => {
  const { user, error } = await requireAuth(request, env)
  if (error) return error

  const body = await request.json().catch(() => ({}))

  await upsertPresence(env.DB, {
    userId: user.sub,
    page: body.page,
    roomId: body.roomId,
    status: body.status || 'active'
  })

  return ok({ alive: true })
}

// GET /auth/me
export const me = async (request, env) => {
  const { user, error } = await requireAuth(request, env)
  if (error) return error

  const fullUser = await findUserById(env.DB, user.sub)
  if (!fullUser) return ERRORS.NOT_FOUND()

  return ok({ user: fullUser })
}