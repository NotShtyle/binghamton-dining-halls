# PowerShell script to set up Git repository
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Setting up Git Repository" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if git is available
try {
    $gitVersion = git --version
    Write-Host "✅ Git is working: $gitVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Git is not found. Please restart your terminal and try again." -ForegroundColor Red
    Write-Host ""
    Write-Host "After restarting, run this script again." -ForegroundColor Yellow
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "Initializing git repository..." -ForegroundColor Yellow
git init
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Error initializing git repository" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "Creating .gitignore..." -ForegroundColor Yellow
if (!(Test-Path ".gitignore")) {
    @"
node_modules/
.env
*.db
.DS_Store
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
.vercel
"@ | Out-File -FilePath ".gitignore" -Encoding UTF8
    Write-Host "✅ Created .gitignore" -ForegroundColor Green
} else {
    Write-Host "✅ .gitignore already exists" -ForegroundColor Green
}

Write-Host ""
Write-Host "Adding files to git..." -ForegroundColor Yellow
git add .
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Error adding files" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "Creating initial commit..." -ForegroundColor Yellow
git commit -m "Initial commit: Binghamton Dining Halls app ready for deployment"
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Error creating commit" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "🎉 Local Git Repository Setup Complete!" -ForegroundColor Green
Write-Host "======================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Go to https://github.com and create a new repository"
Write-Host "2. Name it: binghamton-dining-halls"
Write-Host "3. Make it Public"
Write-Host "4. Copy the repository URL"
Write-Host "5. Run these commands:"
Write-Host "   git remote add origin YOUR_REPO_URL"
Write-Host "   git push -u origin main"
Write-Host ""
Write-Host "Press Enter to open GitHub..."
Read-Host
Start-Process "https://github.com/new"
Write-Host ""
Write-Host "Good luck! 🚀" -ForegroundColor Green
Read-Host "Press Enter to exit"
