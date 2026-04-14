import { resetDailyLimits, setMaintenance } from './limits.js'

export const runCron = async (cron, env) => {
  console.log(`[CRON] Çalışıyor: ${cron}`)

  switch (cron) {
    case '0 0 * * *':
      await dailyReset(env)
      break
    case '0 * * * *':
      await cleanExpiredSessions(env)
      break
    case '*/30 * * * *':
      await cleanPresence(env)
      break
    case '0 3 * * *':
      await processOldSoftDeletes(env)
      break
    default:
      console.log(`[CRON] Tanımsız cron: ${cron}`)
  }
}

const dailyReset = async (env) => {
  await resetDailyLimits(env)
  console.log('[CRON] Günlük limitler sıfırlandı.')
}

const cleanExpiredSessions = async (env) => {
  const now = Math.floor(Date.now() / 1000)
  try {
    await env.DB
      .prepare('DELETE FROM sessions WHERE expires_at < ?')
      .bind(now)
      .run()
    console.log('[CRON] Süresi dolan session\'lar temizlendi.')
  } catch (e) {
    console.error('[CRON] Session temizleme hatası:', e)
  }
}

const cleanPresence = async (env) => {
  const cutoff = Math.floor(Date.now() / 1000) - 90
  try {
    await env.DB
      .prepare('DELETE FROM presence WHERE last_heartbeat < ?')
      .bind(cutoff)
      .run()
    console.log('[CRON] Presence temizlendi.')
  } catch (e) {
    console.error('[CRON] Presence temizleme hatası:', e)
  }
}

const processOldSoftDeletes = async (env) => {
  // 30 günden eski soft delete kayıtları işlenir
  // Her feature buraya kendi temizleme mantığını ekler
  const cutoff = Math.floor(Date.now() / 1000) - (30 * 24 * 60 * 60)

  console.log(`[CRON] Soft delete temizleme başladı. Eşik: ${cutoff}`)

  // Örnek — her feature için ayrı fonksiyon eklenebilir:
  // await cleanOldMessages(env, cutoff)
  // await cleanOldReports(env, cutoff)
}