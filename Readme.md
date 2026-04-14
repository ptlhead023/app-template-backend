# app-template-backend

Cloudflare altyapısı üzerine kurulu, feature-based modüler backend template.
Yeni projede: değişkenleri doldur, setup.ps1 çalıştır, features/ klasörüne özellik ekle.

## Teknoloji
- Cloudflare Workers — HTTP, routing, middleware
- Cloudflare D1 — SQLite veritabanı
- Cloudflare R2 — dosya depolama
- Cloudflare Durable Objects — WebSocket, gerçek zamanlı
- Cloudflare Cron Triggers — zamanlanmış görevler

## Klasör Yapısı
src/
├── _core/         → bir kez yazılır, tüm featurelar kullanır, dokunulmaz
└── features/      → her özellik buraya, bağımsız geliştirilir

## _core Dosyaları
- router.js        → tüm feature route'larını birleştirir
- auth.js          → JWT middleware, 4 seviye: requireAuth / requireMod / requireAdmin / requireOwner
- rateLimit.js     → kullanıcı başına istek limiti, D1'de sayaç
- limits.js        → günlük CF limit takibi, eşik aşılınca maintenance modu
- audit.js         → önemli işlemleri audit_log tablosuna yazar
- errors.js        → standart cevap formatı: { ok, code, message }
- cors.js          → açık origin listesi, credentials destekli
- crypto.js        → WebCrypto API: hash, JWT, token üretme
- validator.js     → tip, uzunluk, format kontrolü, XSS/SQL injection engeli
- cron.js          → zamanlanmış görevler

## Feature Yapısı
Her feature 4 dosyadan oluşur:
- __shared.js  → açıklama bloğu + dışa açılan exportlar, tek giriş noktası
- routes.js    → sadece routing, iş mantığı yok
- schema.sql   → sadece bu feature'ın tabloları, IF NOT EXISTS ile
- queries.js   → tüm SQL sorguları, prepared statement zorunlu

## Kurallar
- _core/ dosyalarına dokunulmaz, eksik varsa önce README güncellenir
- Her feature __shared.js üzerinden erişilir, içteki dosyalar direkt import edilmez
- Her route: auth → rateLimit → validator → queries → audit → response
- Soft delete: deleted_at timestamp, fiziksel silme sadece admin onayıyla
- ID: crypto.randomUUID(), timestamp: Unix integer
- Pagination: her liste endpoint'inde zorunlu
- Token: access 15dk JWT, refresh 7gün httpOnly cookie, rotation aktif
- Heartbeat: 30sn, presence tablosunu günceller, token doğrular
- Broadcast: tek satır yaz, kullanıcılar okuyunca işlenir
- Hata formatı: { ok: false, code, message }
- Başarı formatı: { ok: true, data }
- Liste formatı: { ok: true, data: [], pagination: { page, limit, total, hasMore } }

## Güvenlik
- JWT_SECRET ve REFRESH_SECRET Cloudflare Secrets'ta, kod içinde asla
- CORS wildcard * yok, açık origin listesi
- Her input validator'dan geçer
- SQL prepared statement zorunlu
- Token D1'de hash olarak saklanır
- Refresh token rotation aktif
- Admin dahil her önemli işlem audit_log'a düşer

## Yeni Feature Eklerken
1. src/features/yeni-feature/ klasörü aç
2. __shared.js açıklama bloğunu doldur
3. schema.sql yaz, D1'e uygula:
   wrangler d1 execute DB_ADI --local --file=src/features/yeni-feature/schema.sql
4. queries.js ve routes.js yaz
5. src/_core/router.js içine route'ları ekle
6. Test et

## Claude ile Geliştirme
Her geliştirmede Claude'a şunu at:
- Bu README
- src/ klasörünün ZIP'i
- Ne yapmak istediğini anlatan kısa mesaj

Claude __shared.js dosyalarını okuyarak sistemi anlar,
kurallara uygun şekilde sadece istenen feature'ı yazar.

## Kurulum
1. setup.ps1 üstündeki değişkenleri doldur
2. .\setup.ps1 çalıştır
3. wrangler dev --local

## Cron Görevleri
- 00:00 UTC  → günlük limit sıfırla, maintenance kapat
- Her saat   → süresi dolan session'ları temizle
- 30 dakika  → heartbeat gelmeyenleri presence'dan sil
- 03:00 UTC  → eski soft delete kayıtları işle