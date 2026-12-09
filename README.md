# WarEra Luck Inspector

> **Live Web App:** **[https://war-era-luck.vercel.app/](https://war-era-luck.vercel.app/)**

An open-source statistical luck analytics & Monte Carlo simulation tool built for the **[WarEra.io](https://app.warera.io/)** gaming community.

---

## Why This Exists: One Number for Players, Full Depth for Analysts

Every player opening loot boxes in WarEra eventually asks: *"Am I actually unlucky, or is this just normal variance?"*

This application is deliberately designed around **two layers of progressive disclosure**:

1. **For Casual Players (Instant Clarity):** Enter any WarEra username or profile URL and immediately see a single intuitive **0–100 Luck Score** (`50` = statistical average) and a clear verdict (*"Beating the house"* vs. *"Painful RNG cold streak"*), plus net Gold profit/deficit compared to expected drop odds.
2. **For Data & Economy Enthusiasts (Deep Diagnostics):** Expand into the underlying statistical model — rarity pull rates vs. published odds, cumulative EV trajectory over time, dry-spell / hot-streak analytics, live marketplace order books, full item collection matrices, and one-click CSV export.

---

## Analytical & Game Economy Methodology

Evaluating loot-box RNG fairly in a live player-driven MMO economy requires solving several non-trivial statistical and product problems:

### 1. Unified Portfolio Monte Carlo Simulation (Heavy-Tailed RNG)
Loot distributions are heavily right-skewed (`0.01%` Mythics and `0.04%` Legendaries create massive payout tails), so simple normal approximations or averaging per-box percentiles break down when players open mixed case types (e.g., 2,000 Green Cases + 25 Elite Cases).
* **Approach:** Instead of averaging box counts—which would let cheap drops dilute a rare jackpot—the engine runs a **Unified Portfolio Monte Carlo Simulation** (`4,000` full-account trials for the overall score, plus `5,000` per-box trials for Green & Elite breakdown cards) using a **deterministic seeded PRNG (Mulberry32)**.
* **Output:** Every player's actual total Gold yield is ranked empirically against thousands of simulated players who opened the *exact same case mix*, yielding a true percentile score plus median and 80% outcome brackets (`[P10 – P90]`).

### 2. Live Marketplace Valuation (`5%` Trimmed Mean of 50 Sales)
Static theoretical values go stale as player markets shift.
* **Approach:** For all 36 tradable weapons and armor pieces (`case1` & `case2`), the backend queries the latest `50` completed public `itemMarket` transactions per item, sorts prices, and computes a **5% trimmed mean** (discarding extreme outlier spikes and anomalous transfers), falling back to dismantle scrap floors (`SCRAP_VALUE × live scrap price`) when needed.
* **Informational Separation:** Unopened box market bids (`tradingOrder.getTopOrders`) are tracked separately (*"Market Value If Sold"*) so market arbitrage never pollutes pure RNG luck scoring.

### 3. Adapting to Live Game Patches & Non-Tradable Economies
When WarEra retired **Wooden Cases** and introduced **Toolboxes** (whose 36 tool drops across 6 families are **non-tradable** and lack exact scrap prices):
* **Clean Isolation:** Retired Wooden Cases were filtered out so historical resource crates no longer distort active Gear Case metrics.
* **Production-Roll Scoring:** Rather than inventing arbitrary Gold prices for non-tradable items, Toolbox openings receive a **separate Toolbox Luck Score** powered by a dedicated `5,000`-trial Monte Carlo simulation over exact published tier odds (`35% / 37% / 20% / 6.5% / 1.3% / 0.2%`) and discrete uniform `Production` skill roll bounds (`3–6` common up to `46–65` mythic).

---

## Key Features

- **Main Gear Luck Score (`case1` + `case2`):** Empirical 0–100 percentile rank via portfolio Monte Carlo simulation.
- **Separate Toolbox Luck Score (`toolbox`):** Dedicated simulation over rolled Production stats for non-tradable tools.
- **Cumulative Luck Trajectory Chart:** Interactive SVG timeline comparing cumulative Market Gold pulled vs. expected baseline opening-by-opening.
- **Streaks & Droughts Analytics:** Tracks current dry spell, worst drought without an Epic+ pull, average boxes per jackpot, and best 10-box hot streak.
- **Box-by-Box Rarity Diagnostics:** Visual comparison bars (actual pull % vs. published drop rate markers) with P10/Median/P90 ranges.
- **Live Order Book Inspector:** Click any tradable gear drop to view current live buy/sell orders and recent completed trades.
- **Detailed History Explorer & CSV Export:** Filter by box, rarity, or item type; search rolled skills; inspect grouped 15-minute opening sessions; export filtered history to CSV.

---

## Engineering & Scalability Architecture

Built to analyze accounts with **20,000+ on-chain transactions** smoothly on serverless free tiers (Vercel Hobby: 10s execution timeout, 4.5 MB payload cap) while respecting WarEra's `200 req/min` API limit:

```
Browser (Client)                          Next.js API (Server)              WarEra Public tRPC API
─────────────────                         ────────────────────              ──────────────────────
1. POST /api/market-data  ─────────────►  4 parallel metadata calls  ────►  gameConfig, prices, profile, box bids
                                          36 gear prices (chunks of 6,       50 recent sales/item (5% trimmed mean)
                                          30-min in-memory cache)
2. Streamed cursor loop
   (limit=100, 80ms gap,  ─────────────►  /api/history (or direct if ────►  transaction.getPaginatedTransactions
   2.5s backoff on 429)                   user supplies personal key)
3. On-the-fly classify & discard raw tx
4. Client-side Monte Carlo + Charts (zero 4.5 MB upload / zero 10s server timeout)
```

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Analytics Engine:** Custom statistical library (`lib/luck.ts`, `lib/stats.ts`, `lib/baseline.ts`) — seeded Mulberry32 Monte Carlo, Normal CDF/inverse CDF, Law of Total Variance
- **UI & Visualization:** Custom responsive dark-mode CSS, interactive SVG trajectory charting, `lucide-react` icons
- **Data Source:** WarEra Public tRPC API (`api2.warera.io/trpc/`)

---

## Local Development

### Prerequisites
- Node.js 20+
- A WarEra API key (found in-game under **Profile > Settings**)

### Setup

```bash
git clone https://github.com/icemduru/WarEra-Luck.git
cd WarEra-Luck
npm install
```

Configure your local API key using either method (both are `.gitignore`d):

**Option A — `.env.local`:**
```bash
cp .env.example .env.local
# Edit .env.local and set WARERA_DEFAULT_API_KEY=wae_...
```

**Option B — `X-API-Key.txt`:**
```bash
echo "wae_your_api_key_here" > X-API-Key.txt
```

Run the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You can also deploy to Vercel in one click — see [`DEPLOY.md`](./DEPLOY.md).

---

## Contributing & Feedback

Found a bug, spotted a game update, or have an idea for improving the luck scoring models?
**[Open an issue on GitHub](https://github.com/icemduru/WarEra-Luck/issues)** or submit a pull request!

---

## License

Released under the [MIT License](./LICENSE).  
*Not officially affiliated with WarEra.io. All game assets, logos, and item names belong to their respective creators.*
