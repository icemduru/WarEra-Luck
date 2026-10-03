# Deploying WarEra Luck to Vercel (Free Tier)

We have selected **Vercel** as the ideal deployment platform for this project. Since Next.js is created and maintained by Vercel, it offers **native zero-configuration support** for Next.js 15, React 19, fast serverless routes, automatic asset compression, and instant SSL.

The entire setup runs **100% free** on Vercel's Hobby Tier with no credit card required.

---

## Why Vercel Free Tier Works Smoothly

On free cloud tiers, serverless functions are limited to a 10-second execution window. Paging through thousands of items sequentially inside a single backend function usually causes `504 FUNCTION_INVOCATION_TIMEOUT`. 

**This app is architected to completely prevent timeouts:**
1. **Client-Side Progressive Streaming**: The browser fetches history page-by-page (100 items per request). Each batch completes in ~120ms.
2. **Direct Browser Fetching for Personal Keys**: `api2.warera.io` has open CORS (`Access-Control-Allow-Origin: *`). When visitors provide their own API key, all calls go directly from their browser to WarEra, consuming zero backend execution time.
3. **Sub-50ms Analytics**: Once transactions are fetched, `/api/analyze` calculates Z-scores, normal CDF percentiles, chi-square goodness-of-fit, and streaks in under 50 milliseconds.

---

## Deployment Instructions

### Method 1: Deploy with Git & Vercel Dashboard (Recommended)

This method gives you automatic deployments every time you push code changes to GitHub.

#### Step 1: Initialize Git and Push to GitHub
In your terminal, navigate to the project directory:

```bash
cd lucky_project_gemini
git init
git add .
git commit -m "Deploy WarEra Luck webapp"
```

Create a new repository on [GitHub](https://github.com/new) (public or private), then link and push:

```bash
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git branch -M main
git push -u origin main
```

#### Step 2: Import into Vercel
1. Log in to [vercel.com](https://vercel.com) (you can sign in with your GitHub account).
2. Click **"Add New..."** → **"Project"**.
3. Under "Import Git Repository", find your repository and click **Import**.
4. In the **Configure Project** screen:
   - **Framework Preset**: Next.js (automatically detected)
   - **Root Directory**: `./` (leave default)
   - **Build Command**: `npm run build` (leave default)
   - **Output Directory**: `.next` (leave default)

#### Step 3: Add Environment Variable
Under **Environment Variables**, add the default WarEra API key:
- **Key**: `WARERA_DEFAULT_API_KEY`
- **Value**: `wae_...` (your WarEra API key)
- **Environments**: Check all (Production, Preview, Development)

Click **Deploy**. In ~60 seconds, your site will be live at `https://<your-project>.vercel.app`!

---

### Method 2: Deploy directly from Terminal using Vercel CLI

If you don't want to connect GitHub, you can deploy in one command directly from your terminal:

```bash
cd lucky_project_gemini

# 1. Log in and initialize deployment
npx -y vercel

# Follow the quick prompts:
# ? Set up and deploy "~/lucky_project_gemini"? [Y/n] y
# ? Which scope do you want to deploy to? (Select your account)
# ? Link to existing project? [y/N] n
# ? What's your project's name? warera-luck
# ? In which directory is your code located? ./
# ? Want to modify these settings? [y/N] n

# 2. Add your WarEra API key as an environment variable
npx vercel env add WARERA_DEFAULT_API_KEY production
# Paste your wae_... key when prompted

# 3. Deploy to production
npx vercel --prod
```

Vercel will output your live URL (e.g., `https://warera-luck.vercel.app`).

---

## WarEra API Rate Limits & Token Guidance

- **WarEra Rate Limit**: Each API token has a strict limit of **200 requests per minute**.
- **Shared Default Key vs. Personal Keys**:
  - The `WARERA_DEFAULT_API_KEY` set in Vercel allows anyone to try the app instantly without entering a key.
  - However, if multiple users scan thousands of boxes simultaneously, the shared key may hit the 200 req/min limit.
  - The UI explicitly guides users to supply their personal API key. In WarEra, players get their key by going to:
    **Profile → Settings → Scroll all the way down to the bottom**
  - Personal keys use browser-direct requests with zero load on your Vercel server and avoid shared rate limits.

---

## Verifying Your Live Deployment

Test that your serverless API routes and environment variable are active:

```bash
curl https://<your-project>.vercel.app/api/config
```

Expected response:
```json
{"hasDefaultKey":true}
```

Now open `https://<your-project>.vercel.app` in your browser. Enter any username (e.g. `inter`, `Antti`, `Kerpele`) to inspect complete box opening history, statistical luck percentiles, and live WarEra market orders!
