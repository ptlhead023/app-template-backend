/**
 * FEATURE: auth
 * SORUMLULUK: Kayıt, giriş, çıkış, token yenileme, heartbeat, presence
 * TABLOLAR: users, sessions, presence, rate_limits, system_limits, audit_log
 * ROUTE'LAR:
 *   POST /auth/register   → kayıt
 *   POST /auth/login      → giriş
 *   POST /auth/refresh    → token yenileme (cookie)
 *   POST /auth/logout     → çıkış
 *   POST /auth/heartbeat  → presence güncelleme
 *   GET  /auth/me         → oturum bilgisi
 * BAĞIMLILIK: _core/auth, _core/crypto, _core/errors, _core/audit, _core/rateLimit, _core/validator
 * DIŞA AÇILAN: authRoutes
 */

import { register, login, refresh, logout, heartbeat, me } from './routes.js'

export const authRoutes = [
  { method: 'POST', path: '/auth/register',  handler: register  },
  { method: 'POST', path: '/auth/login',     handler: login     },
  { method: 'POST', path: '/auth/refresh',   handler: refresh   },
  { method: 'POST', path: '/auth/logout',    handler: logout    },
  { method: 'POST', path: '/auth/heartbeat', handler: heartbeat },
  { method: 'GET',  path: '/auth/me',        handler: me        },
]