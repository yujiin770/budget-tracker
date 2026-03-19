# fix-names.ps1
Write-Host "🔧 Fixing file names..." -ForegroundColor Cyan

# Fix backend routes
if (Test-Path "backend/src/routes/v1/transaction.js") {
    Rename-Item "backend/src/routes/v1/transaction.js" "transactions.js" -ErrorAction SilentlyContinue
    Write-Host "✅ Renamed: backend/src/routes/v1/transaction.js → transactions.js" -ForegroundColor Green
}

# Fix backend controllers
if (Test-Path "backend/src/controllers/transaction.js") {
    Rename-Item "backend/src/controllers/transaction.js" "transactions.js" -ErrorAction SilentlyContinue
    Write-Host "✅ Renamed: backend/src/controllers/transaction.js → transactions.js" -ForegroundColor Green
}

# Fix frontend modules
if (Test-Path "frontend/src/js/modules/chart.js") {
    Rename-Item "frontend/src/js/modules/chart.js" "charts.js" -ErrorAction SilentlyContinue
    Write-Host "✅ Renamed: frontend/src/js/modules/chart.js → charts.js" -ForegroundColor Green
}

if (Test-Path "frontend/src/js/modules/transaction.js") {
    Rename-Item "frontend/src/js/modules/transaction.js" "transactions.js" -ErrorAction SilentlyContinue
    Write-Host "✅ Renamed: frontend/src/js/modules/transaction.js → transactions.js" -ForegroundColor Green
}

# Verify the fixes
Write-Host "`n📂 Verifying files..." -ForegroundColor Yellow
Write-Host "Backend routes:"
dir backend/src/routes/v1/ -Name

Write-Host "`nBackend controllers:"
dir backend/src/controllers/ -Name

Write-Host "`nFrontend modules:"
dir frontend/src/js/modules/ -Name

Write-Host "`n🎉 Fixes applied! Try running: npm run dev" -ForegroundColor Green