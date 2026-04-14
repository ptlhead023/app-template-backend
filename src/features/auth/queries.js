import { hashPassword, verifyPassword, generateToken, hashToken, generateJWT } from '../../_core/crypto.js'

export const findUserByEmail = async (db, email) =>
  db.prepare('SELECT * FROM users WHERE email = ? AND deleted_at IS NULL')
    .bind(email)
    .first()

export const findUserByUsername = async (db, username) =>
  db.prepare('SELECT * FROM users WHERE username = ? AND deleted_at IS NULL')
    .bind(username)
    .first()

export const findUserById = async (db, id) =>
  db.prepare('SELECT id, username, email, role, banned, created_at FROM users WHERE id = ? AND deleted_at IS NULL')
    .bind(id)
    .first()

export const createUser = async (db, { username, email, password }) => {
  const id = crypto.randomUUID()
  const password_hash = await hashPassword(password)
  const now = Math.floor(Date.now() / 1000)

  await db.prepare(`
    INSERT INTO users (id, username, email, password_hash, role, created_at)
    VALUES (?, ?, ?, ?, 'user', ?)
  `).bind(id, username, email, password_hash, now).run()

  return { id, username, email, role: 'user', created_at: now }
}

export const validatePassword = async (password, hash) =>
  verifyPassword(password, hash)

export const createSession = async (db, userId, env) => {
  const refreshToken = generateToken()
  const tokenHash = await hashToken(refreshToken)
  const now = Math.floor(Date.now() / 1000)
  const expiresAt = now + 7 * 24 * 60 * 60 // 7 gün

  await db.prepare(`
    INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
    VALUES (?, ?, ?, ?)
  `).bind(tokenHash, userId, expiresAt, now).run()

  const accessToken = await generateJWT(
    { sub: userId },
    env.JWT_SECRET,
    15 * 60 // 15 dakika
  )

  return { accessToken, refreshToken }
}

export const rotateSession = async (db, oldTokenHash, userId, env) => {
  await db.prepare('DELETE FROM sessions WHERE token_hash = ?')
    .bind(oldTokenHash)
    .run()

  return createSession(db, userId, env)
}

export const deleteSession = async (db, tokenHash) =>
  db.prepare('DELETE FROM sessions WHERE token_hash = ?')
    .bind(tokenHash)
    .run()

export const findSession = async (db, tokenHash) =>
  db.prepare(`
    SELECT s.*, u.id as userId, u.username, u.email, u.role, u.banned
    FROM sessions s
    JOIN users u ON s.user_id = u.id
    WHERE s.token_hash = ? AND s.expires_at > ?
  `)
  .bind(tokenHash, Math.floor(Date.now() / 1000))
  .first()

export const upsertPresence = async (db, { userId, page, roomId, status }) =>
  db.prepare(`
    INSERT INTO presence (user_id, page, room_id, status, last_heartbeat)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      page = excluded.page,
      room_id = excluded.room_id,
      status = excluded.status,
      last_heartbeat = excluded.last_heartbeat
  `)
  .bind(userId, page || null, roomId || null, status || 'active', Math.floor(Date.now() / 1000))
  .run()

export const deletePresence = async (db, userId) =>
  db.prepare('DELETE FROM presence WHERE user_id = ?')
    .bind(userId)
    .run()