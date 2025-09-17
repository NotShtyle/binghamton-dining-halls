#!/usr/bin/env node

// GitHub Repository Creation Helper
const fs = require('fs');
const { execSync } = require('child_process');

console.log('🐙 GitHub Repository Creation Helper');
console.log('===================================\n');

// Check if git is available
try {
    execSync('git --version', { stdio: 'ignore' });
    console.log('✅ Git is installed');
} catch (error) {
    console.log('❌ Git is not installed. Please install Git first:');
    console.log('   https://git-scm.com/downloads');
    console.log('\nAfter installing Git, restart your terminal and run this script again.');
    process.exit(1);
}

// Check if we're in a git repository
let isGitRepo = false;
try {
    execSync('git status', { stdio: 'ignore' });
    isGitRepo = true;
    console.log('✅ Git repository already initialized');
} catch (error) {
    console.log('📋 Initializing git repository...');
    try {
        execSync('git init', { stdio: 'inherit' });
        console.log('✅ Git repository initialized');
        isGitRepo = true;
    } catch (gitError) {
        console.log('❌ Error initializing git:', gitError.message);
        process.exit(1);
    }
}

// Create .gitignore if it doesn't exist
if (!fs.existsSync('.gitignore')) {
    console.log('📋 Creating .gitignore...');
    const gitignore = `node_modules/
.env
*.db
.DS_Store
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
.vercel
`;
    fs.writeFileSync('.gitignore', gitignore);
    console.log('✅ Created .gitignore');
}

// Add all files
console.log('📋 Adding files to git...');
try {
    execSync('git add .', { stdio: 'inherit' });
    console.log('✅ Files added to git');
} catch (error) {
    console.log('❌ Error adding files:', error.message);
}

// Create initial commit
console.log('📋 Creating initial commit...');
try {
    execSync('git commit -m "Initial commit: Binghamton Dining Halls app ready for deployment"', { stdio: 'inherit' });
    console.log('✅ Initial commit created');
} catch (error) {
    console.log('❌ Error creating commit:', error.message);
}

console.log('\n🎉 Local Git Setup Complete!');
console.log('============================\n');

console.log('📋 Next Steps to Create GitHub Repository:');
console.log('1. Go to https://github.com and sign in');
console.log('2. Click the "+" icon in the top right corner');
console.log('3. Select "New repository"');
console.log('4. Fill in the details:');
console.log('   - Repository name: binghamton-dining-halls');
console.log('   - Description: Binghamton University Dining Hall Menu App');
console.log('   - Make it Public (required for free Vercel)');
console.log('   - DO NOT initialize with README, .gitignore, or license');
console.log('5. Click "Create repository"');
console.log('6. Copy the repository URL (it will look like: https://github.com/yourusername/binghamton-dining-halls.git)');
console.log('7. Run these commands in your terminal:');
console.log('   git remote add origin https://github.com/yourusername/binghamton-dining-halls.git');
console.log('   git push -u origin main');

console.log('\n🚀 After creating the repository, you can:');
console.log('1. Deploy to Vercel (free hosting)');
console.log('2. Set up Supabase (free database)');
console.log('3. Your app will be live and persistent!');

console.log('\n💰 Total cost: $0/month forever!');
console.log('📖 Read MANUAL-SETUP-GUIDE.md for complete deployment instructions.');

// Create a batch file to help with the next steps
const batchContent = `@echo off
echo.
echo ========================================
echo   GitHub Repository Creation
echo ========================================
echo.
echo Your local git repository is ready!
echo.
echo Next steps:
echo 1. Go to https://github.com
echo 2. Create a new repository named "binghamton-dining-halls"
echo 3. Make it Public
echo 4. Copy the repository URL
echo 5. Run the commands shown above
echo.
echo Press any key to open GitHub...
pause >nul
start https://github.com/new
echo.
echo Good luck! 🚀
pause
`;

fs.writeFileSync('CREATE-GITHUB-REPO.bat', batchContent);
console.log('\n✅ Created CREATE-GITHUB-REPO.bat - double-click to open GitHub!');
