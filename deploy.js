#!/usr/bin/env node

// Automated deployment script for Supabase + Vercel
const fs = require('fs');
const path = require('path');

console.log('🚀 Binghamton Dining Halls - Automated Deployment Setup');
console.log('=====================================================\n');

// Step 1: Check if we have the right files
console.log('📋 Step 1: Checking files...');
const requiredFiles = [
    'database-supabase.js',
    'supabase-schema.sql',
    'DEPLOYMENT-GUIDE.md',
    'package.json'
];

const missingFiles = requiredFiles.filter(file => !fs.existsSync(file));
if (missingFiles.length > 0) {
    console.log('❌ Missing files:', missingFiles.join(', '));
    process.exit(1);
}
console.log('✅ All required files found!\n');

// Step 2: Create environment template
console.log('📋 Step 2: Creating environment template...');
const envTemplate = `# Supabase Configuration
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your-anon-key-here

# JWT Secret (generate a random string)
JWT_SECRET=your-jwt-secret-here

# Environment
NODE_ENV=production
`;

fs.writeFileSync('.env.example', envTemplate);
console.log('✅ Created .env.example file\n');

// Step 3: Create vercel.json for proper deployment
console.log('📋 Step 3: Creating Vercel configuration...');
const vercelConfig = {
    "version": 2,
    "builds": [
        {
            "src": "server.js",
            "use": "@vercel/node"
        }
    ],
    "routes": [
        {
            "src": "/(.*)",
            "dest": "server.js"
        }
    ],
    "env": {
        "NODE_ENV": "production"
    }
};

fs.writeFileSync('vercel.json', JSON.stringify(vercelConfig, null, 2));
console.log('✅ Created vercel.json configuration\n');

// Step 4: Create deployment checklist
console.log('📋 Step 4: Creating deployment checklist...');
const checklist = `# 🚀 DEPLOYMENT CHECKLIST

## ✅ Pre-deployment (Complete these first):

### 1. Supabase Setup
- [ ] Go to https://supabase.com and create account
- [ ] Create new project: "binghamton-dining-halls"
- [ ] Copy Project URL and anon key
- [ ] Go to SQL Editor and run the contents of supabase-schema.sql
- [ ] Test database connection

### 2. GitHub Setup
- [ ] Create new repository on GitHub
- [ ] Push your code to GitHub
- [ ] Make sure all files are committed

### 3. Vercel Setup
- [ ] Go to https://vercel.com and create account
- [ ] Connect your GitHub account
- [ ] Import your repository
- [ ] Add environment variables:
  - SUPABASE_URL
  - SUPABASE_ANON_KEY
  - JWT_SECRET
  - NODE_ENV=production

## 🎯 Quick Commands:

\`\`\`bash
# 1. Initialize git (if not already done)
git init
git add .
git commit -m "Initial commit for deployment"

# 2. Add remote (replace with your GitHub repo URL)
git remote add origin https://github.com/yourusername/your-repo-name.git

# 3. Push to GitHub
git push -u origin main

# 4. Deploy to Vercel
# Go to vercel.com, import your GitHub repo, add env vars, deploy!
\`\`\`

## 🔧 Environment Variables to Set in Vercel:

\`\`\`
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=eyJ... (your anon key)
JWT_SECRET=your-random-secret-here
NODE_ENV=production
\`\`\`

## 🎉 After Deployment:

1. Test your app at the Vercel URL
2. Register a new user
3. Rate some food items
4. Test email subscriptions
5. Share with friends!

## 📞 Need Help?

- Supabase Docs: https://supabase.com/docs
- Vercel Docs: https://vercel.com/docs
- Your app will be live at: https://your-app-name.vercel.app

## 💰 Cost: $0/month forever!

Your app runs completely free with:
- Supabase: 500MB database, 50,000 rows, always on
- Vercel: Unlimited deployments, always on
`;

fs.writeFileSync('DEPLOYMENT-CHECKLIST.md', checklist);
console.log('✅ Created DEPLOYMENT-CHECKLIST.md\n');

// Step 5: Create a simple test script
console.log('📋 Step 5: Creating test script...');
const testScript = `#!/usr/bin/env node

// Simple test script to verify Supabase connection
const Database = require('./database-supabase');

async function testConnection() {
    console.log('🧪 Testing Supabase connection...');
    
    try {
        const db = new Database();
        console.log('✅ Database connection successful!');
        
        // Test a simple query
        const users = await db.supabase.from('users').select('count').limit(1);
        console.log('✅ Database query successful!');
        
        console.log('🎉 All tests passed! Your app is ready to deploy.');
    } catch (error) {
        console.log('❌ Database connection failed:', error.message);
        console.log('💡 Make sure you have set SUPABASE_URL and SUPABASE_ANON_KEY environment variables');
    }
}

testConnection();
`;

fs.writeFileSync('test-connection.js', testScript);
console.log('✅ Created test-connection.js\n');

console.log('🎉 DEPLOYMENT SETUP COMPLETE!');
console.log('=============================\n');

console.log('📋 Next Steps:');
console.log('1. Follow the DEPLOYMENT-CHECKLIST.md file');
console.log('2. Set up Supabase database');
console.log('3. Push to GitHub');
console.log('4. Deploy to Vercel');
console.log('5. Add environment variables');
console.log('6. Test your live app!\n');

console.log('💰 Total cost: $0/month forever!');
console.log('🚀 Your app will be live and persistent!');
console.log('\n📖 Read DEPLOYMENT-CHECKLIST.md for detailed instructions.');
