# Thiết lập và triển khai lần đầu lên Cloudflare (Windows PowerShell 5.1 trở lên)
$ErrorActionPreference = 'Continue'
Set-Location $PSScriptRoot
$Ten = 'dieu-duong-moi'; $Kho = 'dieu-duong-tep'

function Chay([string]$lenh) {
  Write-Host "> $lenh" -ForegroundColor Cyan
  Invoke-Expression $lenh
  if ($LASTEXITCODE -ne 0) { throw "Lệnh bị lỗi: $lenh" }
}
function DocFile($p) { [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot $p), [System.Text.Encoding]::UTF8) }
function GhiFile($p, $nd) { [System.IO.File]::WriteAllText((Join-Path $PSScriptRoot $p), $nd, (New-Object System.Text.UTF8Encoding $false)) }

try {
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Chưa cài Node.js. Tải bản LTS tại https://nodejs.org rồi chạy lại.' }
  if (-not (Test-Path (Join-Path $PSScriptRoot 'package.json'))) { throw 'Không thấy package.json. Hãy để file này trong thư mục dự án.' }

  Write-Host '1/6 Cài thư viện' -ForegroundColor Green
  Chay 'npm install --no-audit --no-fund'

  Write-Host '2/6 Đăng nhập Cloudflare (trình duyệt sẽ mở ra, bấm Allow)' -ForegroundColor Green
  Chay 'npx wrangler login'

  Write-Host '3/6 Cơ sở dữ liệu D1' -ForegroundColor Green
  $cfg = DocFile 'wrangler.jsonc'
  if ($cfg -match 'DAN-ID-D1-VAO-DAY') {
    $id = $null
    try {
      $ds = (npx wrangler d1 list --json 2>$null | Out-String)
      $ds = $ds.Substring($ds.IndexOf('['))
      $m = ($ds | ConvertFrom-Json) | Where-Object { $_.name -eq $Ten }
      if ($m) { $id = $m.uuid }
    } catch {}
    if (-not $id) {
      $out = (npx wrangler d1 create $Ten 2>&1 | Out-String)
      if ($out -match 'database_id"?\s*[:=]\s*"([0-9a-fA-F-]{36})"') { $id = $Matches[1] } else { Write-Host $out }
    }
    if (-not $id) { throw "Không lấy được database_id. Chạy 'npx wrangler d1 list', chép id dán vào wrangler.jsonc thay cho DAN-ID-D1-VAO-DAY rồi chạy lại file này." }
    GhiFile 'wrangler.jsonc' ($cfg.Replace('DAN-ID-D1-VAO-DAY', $id))
    Write-Host "Đã ghi database_id vào wrangler.jsonc: $id"
  } else { Write-Host 'wrangler.jsonc đã có database_id, bỏ qua.' }

  Write-Host '4/6 Kho lưu tệp R2 (ảnh minh chứng, văn bản)' -ForegroundColor Green
  $cfg = DocFile 'wrangler.jsonc'
  if ($cfg -match 'r2_buckets') {
    $tl = Read-Host 'Dùng R2? Cloudflare có thể yêu cầu thẻ thanh toán (gói miễn phí vẫn đủ dùng). Gõ y để dùng, n để bỏ qua'
    if ($tl -match '^(y|Y)') {
      npx wrangler r2 bucket create $Kho
      if ($LASTEXITCODE -ne 0) {
        Write-Host 'Không tạo được bucket (có thể đã tồn tại, hoặc tài khoản chưa bật R2). Xem thông báo phía trên.' -ForegroundColor Yellow
        $c = Read-Host 'Vẫn triển khai với R2? (y/n)'
        if ($c -notmatch '^(y|Y)') { $tl = 'n' }
      }
    }
    if ($tl -notmatch '^(y|Y)') {
      GhiFile 'wrangler.jsonc' ([regex]::Replace($cfg, '(?m)^\s*"r2_buckets".*\r?\n', ''))
      Write-Host 'Đã tắt R2: app vẫn chạy nhưng chưa có ảnh minh chứng và kho văn bản.' -ForegroundColor Yellow
    }
  }

  Write-Host '5/6 Tạo dự án Pages' -ForegroundColor Green
  npx wrangler pages project create $Ten --production-branch main
  if ($LASTEXITCODE -ne 0) { Write-Host 'Dự án có thể đã tồn tại, tiếp tục.' -ForegroundColor Yellow }

  Write-Host '6/6 Triển khai' -ForegroundColor Green
  Chay "npx wrangler pages deploy public --project-name $Ten --branch main --commit-dirty=true"

  Write-Host ''
  Write-Host 'XONG. Mở địa chỉ https://dieu-duong-moi.pages.dev (hoặc địa chỉ in ở trên) để tạo tài khoản quản trị.' -ForegroundColor Green
} catch {
  Write-Host ''
  Write-Host "LỖI: $($_.Exception.Message)" -ForegroundColor Red
}
Read-Host 'Nhấn Enter để đóng'
