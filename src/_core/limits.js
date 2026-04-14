import { ERRORS } from './errors.js'

const THRESHOLDS = {
  worker_requests: 80000,
  d1_reads:        4000000,
  d1_writes:       80000,
  do_requests:     80000,
}

export const checkLimits = async (env) => {
  try {
    const row = await env.DB
      .prepare("SELECT value FROM system_limits WHERE key = 'maintenance_mode'")
      .first()

    if (row?.value === '1') return ERRORS.MAINTENANCE()
  } catch {
    // DB henüz hazır değilse geç
  }
  return null
}

export const incrementLimit = async (env, key, amount = 1) => {
  try {
    await env.DB
      .prepare(`
        INSERT INTO system_limits (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = CAST(value AS INTEGER) + ?
      `)
      .bind(key, amount, amount)
      .run()

    const row = await env.DB
      .prepare('SELECT value FROM system_limits WHERE key = ?')
      .bind(key)
      .first()

    const current = parseInt(row?.value || '0')
    const threshold = THRESHOLDS[key]

    if (threshold && current >= threshold) {
      await setMaintenance(env, true)
    }
  } catch {
    // Sayaç yazılamazsa uygulamayı durdurma
  }
}

export const setMaintenance = async (env, active) => {
  await env.DB
    .prepare(`
      INSERT INTO system_limits (key, value) VALUES ('maintenance_mode', ?)
      ON CONFLICT(key) DO UPDATE SET value = ?
    `)
    .bind(active ? '1' : '0', active ? '1' : '0')
    .run()
}

export const resetDailyLimits = async (env) => {
  const keys = Object.keys(THRESHOLDS)
  for (const key of keys) {
    await env.DB
      .prepare("INSERT INTO system_limits (key, value) VALUES (?, '0') ON CONFLICT(key) DO UPDATE SET value = '0'")
      .bind(key)
      .run()
  }
  await setMaintenance(env, false)
}

export const maintenanceHeader = (response, env) => {
  const headers = new Headers(response.headers)
  headers.set('X-Maintenance', 'false')
  return new Response(response.body, { ...response, headers })
}