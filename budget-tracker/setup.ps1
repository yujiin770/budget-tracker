# setup.ps1 - Complete setup script for Windows
Write-Host "🚀 Setting up Budget Tracker..." -ForegroundColor Cyan

# Check if Node.js is installed
try {
    node --version | Out-Null
    Write-Host "✅ Node.js is installed" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js is not installed. Please install from https://nodejs.org" -ForegroundColor Red
    exit
}

# Create directories
Write-Host "📁 Creating project directories..." -ForegroundColor Yellow

# Create frontend directories
New-Item -ItemType Directory -Force -Path "frontend\public" | Out-Null
New-Item -ItemType Directory -Force -Path "frontend\src\css" | Out-Null
New-Item -ItemType Directory -Force -Path "frontend\src\js\api" | Out-Null
New-Item -ItemType Directory -Force -Path "frontend\src\js\modules" | Out-Null
New-Item -ItemType Directory -Force -Path "frontend\src\js\utils" | Out-Null
New-Item -ItemType Directory -Force -Path "frontend\src\assets\images" | Out-Null
New-Item -ItemType Directory -Force -Path "frontend\src\assets\icons" | Out-Null

# Create backend directories
New-Item -ItemType Directory -Force -Path "backend\src\controllers" | Out-Null
New-Item -ItemType Directory -Force -Path "backend\src\routes\v1" | Out-Null
New-Item -ItemType Directory -Force -Path "backend\src\middleware" | Out-Null
New-Item -ItemType Directory -Force -Path "backend\src\config" | Out-Null
New-Item -ItemType Directory -Force -Path "database" | Out-Null
New-Item -ItemType Directory -Force -Path "config" | Out-Null

Write-Host "  ✅ Directories created" -ForegroundColor Green

# Create empty files
Write-Host "📄 Creating project files..." -ForegroundColor Yellow

 >> "frontend\public\index.html"
 >> "frontend\src\css\styles.css"
 >> "frontend\src\css\responsive.css"
 >> "frontend\src\js\main.js"
 >> "frontend\src\js\api\client.js"
 >> "frontend\src\js\modules\dashboard.js"
 >> "frontend\src\js\modules\transactions.js"
 >> "frontend\src\js\modules\charts.js"
 >> "frontend\src\js\utils\formatters.js"
 >> "frontend\src\js\utils\validators.js"
 >> "backend\src\app.js"
 >> "backend\server.js"
 >> "backend\src\config\supabase.js"
 >> "backend\src\controllers\transactions.js"
 >> "backend\src\controllers\categories.js"
 >> "backend\src\routes\v1\transactions.js"
 >> "backend\src\routes\v1\categories.js"
 >> "backend\src\middleware\auth.js"
 >> "config\.env.example"
 >> "config\vercel.json"
 >> "database\schema.sql"
 >> ".gitignore"
 >> "package.json"
 >> "README.md"

Write-Host "  ✅ Files created" -ForegroundColor Green

# Install dependencies
Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
npm install

Write-Host "
🎉 Setup complete! Run 'npm run dev' to start the app" -ForegroundColor Green
