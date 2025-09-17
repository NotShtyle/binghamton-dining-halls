# 🚀 Manual Setup Guide - No Git Required!

Since Git isn't installed, here's how to deploy your app manually:

## 📋 Step 1: Install Git (Required)

1. **Download Git**: Go to https://git-scm.com/downloads
2. **Install Git**: Run the installer with default settings
3. **Restart your terminal** after installation

## 📋 Step 2: Set up Supabase Database

### 2.1 Create Supabase Account
1. Go to **https://supabase.com**
2. Click **"Start your project"**
3. Sign up with **GitHub** (recommended)
4. Click **"New Project"**

### 2.2 Create Database
1. **Organization**: Choose or create one
2. **Project name**: `binghamton-dining-halls`
3. **Database password**: Generate a strong password (save it!)
4. **Region**: Choose closest to you
5. Click **"Create new project"**

### 2.3 Set up Database Schema
1. In Supabase dashboard → **SQL Editor**
2. Click **"New query"**
3. **Copy the entire contents** of `supabase-schema.sql` file
4. **Paste it** into the SQL editor
5. Click **"Run"** to create all tables

### 2.4 Get Connection Details
1. Go to **Settings** → **API**
2. **Copy these values** (you'll need them later):
   - **Project URL** (looks like: `https://xyz.supabase.co`)
   - **anon public** key (starts with `eyJ...`)

## 📋 Step 3: Set up GitHub Repository

### 3.1 Create Repository
1. Go to **https://github.com**
2. Sign up/login with your account
3. Click **"New repository"**
4. **Repository name**: `binghamton-dining-halls`
5. **Description**: `Binghamton University Dining Hall Menu App`
6. **Make it Public** (required for free Vercel)
7. Click **"Create repository"**

### 3.2 Upload Your Code
**Option A: Using GitHub Desktop (Easiest)**
1. Download **GitHub Desktop**: https://desktop.github.com/
2. Install and sign in
3. Click **"Clone a repository from the Internet"**
4. **Paste your repository URL**
5. **Clone to your computer**
6. **Copy all your project files** into the cloned folder
7. **Commit and push** in GitHub Desktop

**Option B: Using Git Command Line**
```bash
# After installing Git, run these commands:
git init
git add .
git commit -m "Initial commit: Binghamton Dining Halls app"
git remote add origin https://github.com/yourusername/binghamton-dining-halls.git
git push -u origin main
```

## 📋 Step 4: Deploy to Vercel

### 4.1 Create Vercel Account
1. Go to **https://vercel.com**
2. Click **"Sign up"**
3. **Sign up with GitHub** (recommended)

### 4.2 Deploy Your App
1. In Vercel dashboard → **"New Project"**
2. **Import** your GitHub repository
3. **Framework Preset**: Other
4. **Root Directory**: `./`
5. **Build Command**: `npm install`
6. **Output Directory**: Leave empty
7. **Install Command**: `npm install`
8. Click **"Deploy"**

### 4.3 Add Environment Variables
1. Go to your project → **Settings** → **Environment Variables**
2. **Add these variables**:

```
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=eyJ... (your anon key)
JWT_SECRET=your-random-secret-here
NODE_ENV=production
```

3. **Redeploy** your app (go to Deployments → Redeploy)

## 📋 Step 5: Test Your Live App

1. **Visit your Vercel URL** (something like `https://binghamton-dining-halls.vercel.app`)
2. **Test the app**:
   - Register a new user
   - Rate some food items
   - Add comments
   - Subscribe to email updates

## 🎉 You're Done!

Your app is now:
- ✅ **Live on the internet**
- ✅ **Has a persistent database**
- ✅ **Completely free forever**
- ✅ **Never sleeps or resets**

## 🔧 Troubleshooting

### Database Connection Issues
- Check that `SUPABASE_URL` and `SUPABASE_ANON_KEY` are correct
- Verify the database schema was created successfully

### Build Errors
- Make sure all dependencies are in `package.json`
- Check that `database-supabase.js` is being used

### Email Issues
- Verify your email service credentials are set in environment variables

## 💰 Cost Breakdown

- **Supabase**: $0/month (500MB database, 50,000 rows, always on)
- **Vercel**: $0/month (unlimited deployments, always on)
- **Total**: $0/month forever! 🎉

## 📞 Need Help?

- **Supabase Docs**: https://supabase.com/docs
- **Vercel Docs**: https://vercel.com/docs
- **Your app will be live at**: `https://your-app-name.vercel.app`

## 🚀 Next Steps

1. **Share with friends** at Binghamton
2. **Add more features** as needed
3. **Monitor usage** in both dashboards
4. **Enjoy your free, persistent app!**
