export const ok = (data) =>
  Response.json({ ok: true, data })

export const okList = (data, pagination) =>
  Response.json({ ok: true, data, pagination })

export const err = (code, message, status = 400) =>
  Response.json({ ok: false, code, message }, { status })

export const ERRORS = {
  NOT_FOUND:        () => err('NOT_FOUND', 'Bulunamadı.', 404),
  UNAUTHORIZED:     () => err('UNAUTHORIZED', 'Giriş gerekli.', 401),
  FORBIDDEN:        () => err('FORBIDDEN', 'Yetkin yok.', 403),
  VALIDATION:       (msg) => err('VALIDATION_ERROR', msg, 400),
  RATE_LIMITED:     () => err('RATE_LIMITED', 'Çok fazla istek.', 429),
  MAINTENANCE:      () => err('MAINTENANCE', 'Sistem bakımda.', 503),
  SERVER_ERROR:     () => err('SERVER_ERROR', 'Sunucu hatası.', 500),
}