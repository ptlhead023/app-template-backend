export const audit = async (env, { actor, action, targetType, targetId, detail = {} }) => {
  try {
    await env.DB
      .prepare(`
        INSERT INTO audit_log (id, actor_id, action, target_type, target_id, detail, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        crypto.randomUUID(),
        actor,
        action,
        targetType || null,
        targetId || null,
        JSON.stringify(detail),
        Math.floor(Date.now() / 1000)
      )
      .run()
  } catch {
    // Audit log yazılamazsa işlemi durdurma, sadece geç
  }
}

// Sabit action isimleri — tutarlılık için buradan kullan
export const ACTIONS = {
  LOGIN:           'LOGIN',
  LOGOUT:          'LOGOUT',
  REGISTER:        'REGISTER',
  BAN:             'BAN',
  UNBAN:           'UNBAN',
  ROLE_CHANGE:     'ROLE_CHANGE',
  ITEM_TRANSFER:   'ITEM_TRANSFER',
  ADMIN_MESSAGE:   'ADMIN_MESSAGE',
  MOD_ACTION:      'MOD_ACTION',
  ROOM_OPEN:       'ROOM_OPEN',
  ROOM_CLOSE:      'ROOM_CLOSE',
  REPORT_RESOLVE:  'REPORT_RESOLVE',
  CONTENT_DELETE:  'CONTENT_DELETE',
  DATA_EXPORT:     'DATA_EXPORT',
  PHYSICAL_DELETE: 'PHYSICAL_DELETE',
  MAINTENANCE:     'MAINTENANCE',
}