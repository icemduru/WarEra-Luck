"use client";

import { HelpCircle, ChevronDown, BookOpen } from "lucide-react";
import { useState } from "react";

export default function MathExplainer() {
  const [open, setOpen] = useState(false);

  return (
    <div
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border-card)",
        borderRadius: "var(--radius-lg)",
        padding: "20px 24px",
        marginBottom: "32px",
      }}
    >
      <div
        onClick={() => setOpen(!open)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          cursor: "pointer",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", fontWeight: 700, fontSize: "15px" }}>
          <BookOpen size={18} color="#f59e0b" />
          <span>How the Statistical Luck Engine Works (The Transparent Math)</span>
        </div>
        <ChevronDown
          size={18}
          style={{
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.2s ease",
            color: "var(--text-muted)",
          }}
        />
      </div>

      {open && (
        <div style={{ marginTop: "16px", paddingTop: "16px", borderTop: "1px solid var(--border-subtle)", fontSize: "14px", color: "var(--text-muted)", lineHeight: "1.65" }}>
          <p style={{ marginBottom: "12px" }}>
            <strong>1. True Market Gold Valuation:</strong> Every drop is valued in <strong>Gold</strong> using live WarEra marketplace prices:
            weapons and equipment are evaluated using the arithmetic mean of recent sales on the public <code>itemMarket</code>, while Wooden Case resources (steel, iron, food, ammo) are priced via live <code>itemTrading.getPrices</code>.
          </p>

          <p style={{ marginBottom: "12px" }}>
            <strong>2. Expected Odds Baseline in Market Gold:</strong>
            The expected yield for each case is calculated by weighting the real average market price of each rarity tier by its official published probability:
            <br />
            <code style={{ background: "#0f172a", padding: "2px 6px", borderRadius: "4px", color: "#93c5fd" }}>
              E[Gold] = Σ P(tier) · MeanMarketPrice(tier)
            </code>
            <br />
            This ensures both <em>What You Found</em> and <em>Usually Worth</em> are measured in the exact same real-world currency.
          </p>

          <p style={{ marginBottom: "12px" }}>
            <strong>3. How Your Overall Luck Score (0 – 100) is Calculated:</strong>
            Your Luck Score is an empirical <strong>portfolio percentile rank</strong>. A score of <strong>92</strong> means that out of 100 players who opened the exact same mix of boxes you did (e.g. 600 Green Cases + 20 Elite Cases + 30 Wooden Cases), your total market Gold outcome beat 92 of them.
            <br />
            To calculate this authentically, the engine runs a <strong>Unified Portfolio Monte Carlo Simulation (4,000 trials)</strong>. Instead of naively averaging box counts (which would allow cheap 0.5-Gold wooden crates to dilute a high-tier jackpot), the simulation generates 4,000 full player outcomes across your entire inventory of opened cases using official game drop probabilities and live item market prices. Your actual total Gold payout is then ranked against all 4,000 simulated players.
          </p>

          <p style={{ marginBottom: "12px" }}>
            <strong>4. Box-by-Box Breakdown & Median Brackets:</strong>
            Individual case cards (Green, Elite, Wooden) also run dedicated 5,000-trial simulations to show your specific performance per case type, providing the true median Gold payout and 80% outcome range (P10 to P90).
          </p>

          <p style={{ marginBottom: "12px" }}>
            <strong>5. Unopened Box Market Value (Informational):</strong>
            We query the live order book (<code>tradingOrder.getTopOrders</code>) to calculate how much Gold you would have received if you had sold the unopened boxes directly to market buyers, kept strictly separate from your odds-based luck score.
          </p>

          <p>
            <strong>6. Profile "Career Cases Opened" vs. Total Openings:</strong> In WarEra, the in-game profile leaderboard ranking stat (<em>Career Cases Opened</em>) strictly counts <strong>Gear Cases (Green Cases and Elite Cases)</strong>. It completely ignores Wooden Cases (resource crates). Our inspector scans your entire on-chain transaction ledger, analyzing your Green Cases, Elite Cases, and Wooden Cases individually and in combination.
          </p>
        </div>
      )}
    </div>
  );
}
