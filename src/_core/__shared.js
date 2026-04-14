/**
 * MODÜL: _core
 * SORUMLULUK: Tüm backend'in ortak altyapısı
 * DOSYALAR: router, auth, rateLimit, limits, audit, errors, cors, crypto, validator, cron
 * KURAL: Bu dosyalara feature geliştirirken dokunulmaz.
 *        Eksik varsa önce bu dosya güncellenir, sonra kod yazılır.
 * DIŞA AÇILAN: Aşağıdaki tüm export'lar
 */

export { router } from './router.js'
export { requireAuth, requireMod, requireAdmin, requireOwner } from './auth.js'
export { rateLimit } from './rateLimit.js'
export { checkLimits, incrementLimit, setMaintenance } from './limits.js'
export { audit, ACTIONS } from './audit.js'
export { ok, okList, err, ERRORS } from './errors.js'
export { handleCORS, addCORSHeaders } from './cors.js'
export { hashPassword, verifyPassword, generateToken, hashToken, generateJWT, verifyJWT } from './crypto.js'
export { validate, sanitize, sanitizeObject } from './validator.js'