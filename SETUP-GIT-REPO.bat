@echo off
echo.
echo ========================================
echo   Setting up Git Repository
echo ========================================
echo.

echo Checking Git installation...
git --version
if %errorlevel% neq 0 (
    echo.
    echo ❌ Git is not found. Please restart your terminal and try again.
    echo.
    echo After restarting, double-click this file again.
    pause
    exit /b 1
)

echo.
echo ✅ Git is working!
echo.

echo Initializing git repository...
git init
if %errorlevel% neq 0 (
    echo ❌ Error initializing git repository
    pause
    exit /b 1
)

echo.
echo Creating .gitignore...
if not exist .gitignore (
    echo node_modules/ > .gitignore
    echo .env >> .gitignore
    echo *.db >> .gitignore
    echo .DS_Store >> .gitignore
    echo *.log >> .gitignore
    echo npm-debug.log* >> .gitignore
    echo yarn-debug.log* >> .gitignore
    echo yarn-error.log* >> .gitignore
    echo .vercel >> .gitignore
    echo ✅ Created .gitignore
) else (
    echo ✅ .gitignore already exists
)

echo.
echo Adding files to git...
git add .
if %errorlevel% neq 0 (
    echo ❌ Error adding files
    pause
    exit /b 1
)

echo.
echo Creating initial commit...
git commit -m "Initial commit: Binghamton Dining Halls app ready for deployment"
if %errorlevel% neq 0 (
    echo ❌ Error creating commit
    pause
    exit /b 1
)

echo.
echo 🎉 Local Git Repository Setup Complete!
echo ======================================
echo.
echo Next steps:
echo 1. Go to https://github.com and create a new repository
echo 2. Name it: binghamton-dining-halls
echo 3. Make it Public
echo 4. Copy the repository URL
echo 5. Run these commands:
echo    git remote add origin YOUR_REPO_URL
echo    git push -u origin main
echo.
echo Press any key to open GitHub...
pause >nul
start https://github.com/new
echo.
echo Good luck! 🚀
pause
