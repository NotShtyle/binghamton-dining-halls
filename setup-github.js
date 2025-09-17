#!/usr/bin/env node

// GitHub setup helper script
const { execSync } = require('child_process');
const fs = require('fs');

console.log('🐙 GitHub Setup Helper');
console.log('=====================\n');

// Check if git is initialized
try {
    execSync('git status', { stdio: 'ignore' });
    console.log('✅ Git repository already initialized');
} catch (error) {
    console.log('📋 Initializing git repository...');
    try {
        execSync('git init', { stdio: 'inherit' });
        console.log('✅ Git repository initialized');
    } catch (gitError) {
        console.log('❌ Git not found. Please install Git first:');
        console.log('   https://git-scm.com/downloads');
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

console.log('\n🎉 GitHub setup complete!');
console.log('========================\n');

console.log('📋 Next steps:');
console.log('1. Go to https://github.com and create a new repository');
console.log('2. Copy the repository URL');
console.log('3. Run these commands:');
console.log('   git remote add origin https://github.com/yourusername/your-repo-name.git');
console.log('   git push -u origin main');
console.log('\n4. Then go to https://vercel.com and import your repository');
console.log('5. Follow the DEPLOYMENT-CHECKLIST.md for complete instructions');

console.log('\n💰 Your app will be completely free forever!');
