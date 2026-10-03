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
            <strong>3. Background Monte Carlo Simulation (5,000 runs):</strong>
            Because jackpot drops (like Snipers or Mythics) create skewed distributions, we run 5,000 independent simulated player trials in the background for your exact case mix. This produces an empirical percentile rank, true median payout, and 80% bracket.
          </p>

          <p style={{ marginBottom: "12px" }}>
            <strong>4. Unopened Box Market Value (Informational):</strong>
            We query the live order book (<code>tradingOrder.getTopOrders</code>) to calculate how much Gold you would have received if you sold the unopened boxes directly to market buyers, kept strictly separate from your luck score.
          </p>

          <p>
            <strong>5. Profile "Career Cases Opened" vs. Total Openings:</strong> In WarEra, the in-game profile leaderboard ranking stat (<em>Career Cases Opened</em>) strictly counts <strong>Gear Cases (Green Cases and Elite Cases)</strong>. It completely ignores Wooden Cases (resource crates). Our inspector analyzes all on-chain transactions, analyzing your Green Cases, Elite Cases, and Wooden Cases individually and combined.
          </p>
        </div>
      )}
    </div>
  );
}
