# Deployment Guide

## ✅ Your Code is Ready!

Your project has been optimized and committed to Git. Follow these steps to deploy:

---

## Step 1: Create GitHub Repository

1. Go to https://github.com/new
2. Enter repository name: `ftc-drive-simulator` (or your choice)
3. **Keep it PUBLIC** (required for Vercel free tier)
4. **DO NOT** initialize with README (we already have one)
5. Click "Create repository"

---

## Step 2: Push Your Code to GitHub

Copy and run these commands in your terminal (replace `YOUR_USERNAME` with your GitHub username):

```bash
# Add GitHub as remote origin
git remote add origin https://github.com/YOUR_USERNAME/ftc-drive-simulator.git

# Push to GitHub
git branch -M main
git push -u origin main
```

**First time pushing?** You may need to authenticate with GitHub. Use a Personal Access Token (not password):
- Go to: https://github.com/settings/tokens
- Generate new token (classic)
- Select `repo` scope
- Use token as password when prompted

---

## Step 3: Deploy to Vercel

### Option A: Vercel CLI (Fastest)
```bash
# Install Vercel CLI (if not installed)
npm install -g vercel

# Deploy
vercel
```

### Option B: Vercel Dashboard (Easiest)
1. Go to https://vercel.com/new
2. Click "Import Git Repository"
3. Select your GitHub repository
4. Click "Deploy" (Vercel will auto-detect Vite settings)

---

## Performance Optimizations Applied

✅ **Production Build Optimizations**
- Code minification and tree-shaking
- Console logs removed
- Chunk splitting for better caching

✅ **Asset Optimization**
- Aggressive caching headers (1 year for static assets)
- HTML always fresh (no cache)

✅ **Bundle Optimization**
- Three.js and Cannon-es in separate chunks
- Faster initial load times

---

## Commands Reference

```bash
# Development server
npm run dev

# Build for production (test locally)
npm run build

# Preview production build
npm run preview

# Deploy to Vercel
vercel
```

---

## Next Steps After Deployment

1. **Share your URL**: Vercel will give you a `.vercel.app` URL
2. **Custom Domain** (optional): Add custom domain in Vercel dashboard
3. **Analytics** (optional): Enable Vercel Analytics for free

---

## Troubleshooting

**Build fails on Vercel?**
- Check build logs for errors
- Ensure `package.json` dependencies are correct
- Try `npm run build` locally first

**Slow performance?**
- 3D models are large - this is normal for first load
- Assets will be cached after first visit
- Consider compressing `.glb` files if needed

---

Your simulator is production-ready! 🚀
