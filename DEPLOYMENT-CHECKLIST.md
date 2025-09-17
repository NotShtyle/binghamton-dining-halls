# 🚀 Deployment Checklist

## ✅ Pre-deployment (Complete these first):

### 1. Supabase Setup
- [ ] Go to https://supabase.com and create account
- [ ] Create new project: "binghamton-dining-halls"
- [ ] Copy Project URL and anon key
- [ ] Go to SQL Editor and run the contents of `supabase-schema.sql`
- [ ] Test database connection

### 2. GitHub Setup
- [ ] Create new repository on GitHub
- [ ] Upload your code to GitHub
- [ ] Make sure all files are committed

### 3. Vercel Setup
- [ ] Go to https://vercel.com and create account
- [ ] Connect your GitHub account
- [ ] Import your repository
- [ ] Add environment variables:
  - `SUPABASE_URL`
  - `SUPABASE_ANON_KEY`
  - `JWT_SECRET`
  - `NODE_ENV=production`

## 🎯 Quick Commands:

```bash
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
```

## 🔧 Environment Variables to Set in Vercel:

```
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=eyJ... (your anon key)
JWT_SECRET=your-random-secret-here
NODE_ENV=production
```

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
- GitHub: Free code repository
- Total: Completely free forever!