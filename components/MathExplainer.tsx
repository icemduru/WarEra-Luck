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
            <strong>1. True Market Gold Valuation (Gear Cases):</strong> Every Green Case and Elite Case drop is valued in <strong>Gold</strong> using live WarEra marketplace prices:
            weapons and equipment are evaluated using a 5% trimmed mean of the latest 50 sales on the public <code>itemMarket</code> (with dismantle scrap floor fallback). Retired Wooden Cases have been removed from scoring.
          </p>

          <p style={{ marginBottom: "12px" }}>
            <strong>2. Expected Odds Baseline in Market Gold:</strong>
            The expected yield for each Gear Case is calculated by weighting the real average market price of each rarity tier by its official published probability:
            <br />
            <code style={{ background: "#0f172a", padding: "2px 6px", borderRadius: "4px", color: "#93c5fd" }}>
              E[Gold] = Σ P(tier) · MeanMarketPrice(tier)
            </code>
            <br />
            This ensures both <em>What You Found</em> and <em>Usually Worth</em> are measured in the exact same real-world currency.
          </p>

          <p style={{ marginBottom: "12px" }}>
            <strong>3. How Your Main Gear Luck Score (0 – 100) is Calculated:</strong>
            Your main Luck Score covers <strong>Green Cases and Elite Cases</strong> as an empirical <strong>portfolio percentile rank</strong>. A score of <strong>92</strong> means that out of 100 players who opened the exact same mix of Green and Elite boxes you did, your total market Gold outcome beat 92 of them via our <strong>Unified Portfolio Monte Carlo Simulation (4,000 trials)</strong>.
          </p>

          <p style={{ marginBottom: "12px" }}>
            <strong>4. Separate Toolbox Luck Score (Non-Tradable Production Simulation):</strong>
            Because Toolbox tools are <strong>non-tradable</strong> on the marketplace and dismantle scrap values are not exact, they cannot be priced in Gold. Instead, Toolbox openings are scored in a dedicated section below using a <strong>5,000-run Monte Carlo simulation of rolled Production skill points</strong> across official Toolbox odds (35% Common 3–6 · 37% Uncommon 7–12 · 20% Rare 13–20 · 6.5% Epic 21–30 · 1.3% Leg 31–45 · 0.2% Mythic 46–65). Have feedback or ideas on improving Toolbox scoring?{" "}
            <a
              href="https://github.com/icemduru/WarEra-Luck/issues"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#93c5fd", textDecoration: "underline" }}
            >
              Open an issue on GitHub
            </a>
            !
          </p>

          <p style={{ marginBottom: "12px" }}>
            <strong>5. Unopened Box Market Value (Informational):</strong>
            We query the live order book (<code>tradingOrder.getTopOrders</code>) to calculate how much Gold you would have received if you had sold your unopened Green &amp; Elite boxes directly to market buyers, kept strictly separate from your odds-based luck score.
          </p>

          <p>
            <strong>6. Profile "Career Cases Opened" vs. Analyzed Boxes:</strong> In WarEra, the in-game profile leaderboard ranking stat (<em>Career Cases Opened</em>) counts <strong>Gear Cases (Green Cases and Elite Cases)</strong>. Our main Luck Score follows this exact same Green + Elite scope, while retired Wooden Cases are excluded and Toolboxes are evaluated separately below.
          </p>
        </div>
      )}
    </div>
  );
}
