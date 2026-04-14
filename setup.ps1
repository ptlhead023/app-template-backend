# ─────────────────────────────────────────
#  KURULUM DEĞİŞKENLERİ — sadece burayı doldur
# ─────────────────────────────────────────

$PROJECT_NAME     = "benim-projem"          # proje adı (boşluk olmadan)
$DB_NAME          = "benim-projem-db"       # D1 database adı
$R2_BUCKET        = "benim-projem-bucket"   # R2 bucket adı
$JWT_SECRET       = "buraya-gizli-key-yaz"  # JWT secret
$REFRESH_SECRET   = "buraya-baska-key-yaz"  # Refresh token secret
$ALLOWED_ORIGINS  = "http://localhost:5173"  # Frontend adresi

# ─────────────────────────────────────────
#  KURULUM — aşağıya dokunma
# ─────────────────────────────────────────

Write-Host ""
Write-Host "== $PROJECT_NAME kurulumu başlıyor ==" -ForegroundColor Cyan

# 1. wrangler.toml güncelle
Write-Host ""
Write-Host "[1/4] wrangler.toml yazılıyor..." -ForegroundColor Yellow

$toml = @"
name = "$PROJECT_NAME"
main = "src/index.js"
compatibility_date = "2024-01-01"
compatibility_flags = ["nodejs_compat"]

[[d1_databases]]
binding = "DB"
database_name = "$DB_NAME"
database_id = "PLACEHOLDER"

[[r2_buckets]]
binding = "R2"
bucket_name = "$R2_BUCKET"

[triggers]
crons = [
  "0 0 * * *",
  "0 * * * *",
  "*/30 * * * *",
  "0 3 * * *"
]
"@

$toml | Out-File -FilePath "wrangler.toml" -Encoding utf8
Write-Host "wrangler.toml yazıldı." -ForegroundColor Green

# 2. .env yaz
Write-Host ""
Write-Host "[2/4] .env yazılıyor..." -ForegroundColor Yellow

$env_content = @"
JWT_SECRET=$JWT_SECRET
REFRESH_SECRET=$REFRESH_SECRET
APP_ENV=development
ALLOWED_ORIGINS=$ALLOWED_ORIGINS
"@

$env_content | Out-File -FilePath ".env" -Encoding utf8
Write-Host ".env yazıldı." -ForegroundColor Green

# 3. D1 database oluştur
Write-Host ""
Write-Host "[3/4] D1 database oluşturuluyor..." -ForegroundColor Yellow

$d1_output = wrangler d1 create $DB_NAME 2>&1
Write-Host $d1_output

$db_id = ($d1_output | Select-String -Pattern 'database_id\s*=\s*"([^"]+)"').Matches.Groups[1].Value

if ($db_id) {
  Write-Host "Database ID alındı: $db_id" -ForegroundColor Green
  (Get-Content "wrangler.toml") -replace "PLACEHOLDER", $db_id | Set-Content "wrangler.toml"
  Write-Host "wrangler.toml güncellendi." -ForegroundColor Green
} else {
  Write-Host "Database ID alınamadı, wrangler.toml içinde PLACEHOLDER'ı elle değiştir." -ForegroundColor Red
}

# 4. Schema uygula
Write-Host ""
Write-Host "[4/4] Schema uygulanıyor..." -ForegroundColor Yellow

wrangler d1 execute $DB_NAME --local --file=src/features/auth/schema.sql

Write-Host ""
Write-Host "== Kurulum tamamlandı ==" -ForegroundColor Cyan
Write-Host ""
Write-Host "Başlatmak için:" -ForegroundColor White
Write-Host "  wrangler dev --local" -ForegroundColor Green
Write-Host ""