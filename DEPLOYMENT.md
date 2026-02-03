# Deploying VC CRM

## Quick Deploy to Railway (Recommended)

### 1. Push to GitHub

```bash
cd vc-crm

# Initialize git (if not already done)
git init
git add .
git commit -m "Initial commit - VC CRM"

# Create a new repo on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/vc-crm.git
git branch -M main
git push -u origin main
```

### 2. Deploy on Railway

1. Go to [railway.app](https://railway.app)
2. Sign in with GitHub
3. Click **"New Project"** → **"Deploy from GitHub repo"**
4. Select your `vc-crm` repository
5. Railway will auto-detect the Node.js app

### 3. Set Environment Variables

In Railway dashboard, go to your project → **Variables** tab and add:

| Variable | Value |
|----------|-------|
| `NODE_ENV` | `production` |
| `JWT_SECRET` | (generate: `openssl rand -hex 64`) |
| `JWT_REFRESH_SECRET` | (generate: `openssl rand -hex 64`) |
| `PORT` | `3001` (Railway may set this automatically) |

### 4. Access Your App

Railway will provide a URL like `your-app.up.railway.app`

## Default Login Credentials

After first deploy, use these credentials:
- **Email:** `admin@example.com`
- **Password:** `Admin123!@#456`

Or:
- **Email:** `demo@example.com`
- **Password:** `Demo123!@#456`

## Alternative: Deploy to Render

1. Go to [render.com](https://render.com)
2. Create a new **Web Service**
3. Connect your GitHub repo
4. Set:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
5. Add environment variables (same as Railway)

## Local Development

```bash
# Install dependencies
npm run install-all

# Run in development mode
npm run dev

# Or run server only
npm run server
```

## Notes

- SQLite database is stored in `server/vc-crm.db`
- On free tiers, the database resets if the instance restarts
- For persistent data, consider upgrading or using an external database
