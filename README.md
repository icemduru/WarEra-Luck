# WarEra Luck Inspector v2.0

A high-performance probability and luck analytics suite for the browser MMO [WarEra.io](https://app.warera.io/).

Answers the ultimate question for any WarEra player: **How lucky have you actually been?**

---

## Key Features

- **Hero Intro Experience**: Featuring official game artwork (`warluck_intro_fig.png`) and in-game case previews (`case1_green_case.png`, `case2_elite.png`, `woodenCase.png`).
- **Live Scrap-Equivalence Valuation**: Converts equipment dismantles and resource stacks to a unified scrap baseline based on live market prices.
- **True Percentile Luck Score (0 - 100)**: Evaluates whether your cumulative return is beating the published odds, normalized via Central Limit Theorem and Normal CDF.
- **Interactive Luck Trajectory Chart**: Visual SVG time-series of your actual scrap yield versus the mathematical expectation across every opening.
- **Streaks & Droughts Analytics**:
  - Current Dry Spell counter (boxes since last Rare+)
  - Longest Drought record (worst drought experienced)
  - Average boxes per Rare+ drop vs Poisson expectation
  - Best Lucky Burst tracker (most Rare+ in any 10-box window)
- **Detailed History Explorer**:
  - Search any drop or rolled skill (`Armor +5`, `Precision +4`, `Crit +7%`, etc.)
  - Filter by Case type, Rarity, and Item classification (Equipment vs Resources)
  - Sort by Date or Scrap Value
  - 3 dynamic viewing modes: **Card Grid**, **Compact Table**, and **Grouped Sessions**
  - One-click CSV and JSON export
- **Loot Collection Matrix**: Visual inventory grid showing counts and scrap yields for every unique item pulled.
- **Vercel & Netlify Free Tier Optimized**: Chunked streaming paging guarantees zero 10-second serverless execution timeouts.

---

## Quick Start (Local Development)

```bash
# Navigate to the project
cd lucky_project_gemini

# Install dependencies
npm install

# Start local development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000). The app automatically reads `X-API-Key.txt` for local development.

---

## Deployment

Refer to [`DEPLOY.md`](./DEPLOY.md) for 1-click deployment guides to **Vercel** or **Netlify** under their free tier plans.
