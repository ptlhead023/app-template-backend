import { ERRORS } from './errors.js'

// Her endpoint için farklı limit tanımlanabilir
// Örnek: { limit: 20, windowSeconds: 60 }
const DEFAULT = { limit: 60, windowSeconds: 60 }

export const rateLimit = async (env, userId, endpoint, options = {}) => {
  const { limit, windowSeconds } = { ...DEFAULT, ...options }
  const now = Math.floor(Date.now() / 1000)
  const window = Math.floor(now / windowSeconds)
  const key = `${userId}:${endpoint}:${window}`

  try {
    const row = await env.DB
      .prepare('SELECT count FROM rate_limits WHERE key = ?')
      .bind(key)
      .first()

    if (row) {
      if (row.count >= limit) return ERRORS.RATE_LIMITED()

      await env.DB
        .prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ?')
        .bind(key)
        .run()
    } else {
      await env.DB
        .prepare('INSERT INTO rate_limits (key, count, expires_at) VALUES (?, 1, ?)')
        .bind(key, now + windowSeconds * 2)
        .run()
    }
  } catch {
    // Rate limit tablosu yoksa geç, uygulamayı durdurma
  }

  return null
}