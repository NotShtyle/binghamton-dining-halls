# Free Deployment Guide: Supabase + Vercel

This guide will help you deploy your Binghamton Dining Hall app for **completely free** with a persistent database.

## Step 1: Set up Supabase Database

### 1.1 Create Supabase Account
1. Go to [https://supabase.com](https://supabase.com)
2. Click "Start your project"
3. Sign up with GitHub
4. Click "New Project"

### 1.2 Create Database
1. **Choose organization** (or create one)
2. **Project name**: `binghamton-dining-halls`
3. **Database password**: Generate a strong password (save it!)
4. **Region**: Choose closest to you
5. Click "Create new project"

### 1.3 Set up Database Schema
1. In your Supabase dashboard, go to **SQL Editor**
2. Click **"New query"**
3. Copy and paste the contents of `supabase-schema.sql`
4. Click **"Run"** to create all tables

### 1.4 Get Connection Details
1. Go to **Settings** → **API**
2. Copy these values (you'll need them later):
   - **Project URL** (looks like: `https://xyz.supabase.co`)
   - **anon public** key (starts with `eyJ...`)

## Step 2: Set up Vercel Hosting

### 2.1 Create Vercel Account
1. Go to [https://vercel.com](https://vercel.com)
2. Click "Sign up"
3. Sign up with GitHub

### 2.2 Prepare Your Code
1. **Replace** `database.js` with `database-supabase.js`
2. **Update** `server.js` to use the new database:
   ```javascript
   const Database = require('./database-supabase');
   ```

### 2.3 Push to GitHub
1. Create a new repository on GitHub
2. Push your code:
   ```bash
   git add .
   git commit -m "Prepare for Supabase deployment"
   git push origin main
   ```

### 2.4 Deploy to Vercel
1. In Vercel dashboard, click **"New Project"**
2. **Import** your GitHub repository
3. **Framework Preset**: Other
4. **Root Directory**: `./`
5. **Build Command**: `npm install`
6. **Output Directory**: Leave empty
7. **Install Command**: `npm install`
8. Click **"Deploy"**

## Step 3: Configure Environment Variables

### 3.1 In Vercel Dashboard
1. Go to your project → **Settings** → **Environment Variables**
2. Add these variables:

```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=eyJ... (your anon key)
JWT_SECRET=your-secret-key-here
NODE_ENV=production
```

### 3.2 Redeploy
1. Go to **Deployments** tab
2. Click **"Redeploy"** on the latest deployment

## Step 4: Test Your Deployment

1. **Visit your Vercel URL** (something like `https://your-app.vercel.app`)
2. **Test the app**:
   - Register a new user
   - Rate some food items
   - Add comments
   - Subscribe to email updates

## Step 5: Set up Custom Domain (Optional)

1. In Vercel dashboard → **Settings** → **Domains**
2. Add your custom domain
3. Follow DNS instructions

## Troubleshooting

### Database Connection Issues
- Check that `SUPABASE_URL` and `SUPABASE_ANON_KEY` are correct
- Verify the database schema was created successfully

### Build Errors
- Make sure all dependencies are in `package.json`
- Check that `database-supabase.js` is being used instead of `database.js`

### Email Issues
- Verify your email service credentials are set in environment variables
- Check Supabase logs for any errors

## Free Tier Limits

### Supabase Free Tier:
- ✅ **500MB database storage**
- ✅ **50,000 rows**
- ✅ **2GB bandwidth/month**
- ✅ **Always on** (no sleep mode)

### Vercel Free Tier:
- ✅ **Unlimited deployments**
- ✅ **100GB bandwidth/month**
- ✅ **Always on** (no sleep mode)
- ✅ **Custom domains**

## Cost: $0/month forever! 🎉

Your app will run completely free with these generous limits. You'll likely never hit them for a dining hall menu app.

## Next Steps

1. **Monitor usage** in both Supabase and Vercel dashboards
2. **Set up monitoring** (optional)
3. **Add more features** as needed
4. **Share with friends** at Binghamton!

## Support

- **Supabase Docs**: https://supabase.com/docs
- **Vercel Docs**: https://vercel.com/docs
- **Your app will be live at**: `https://your-app.vercel.app`
