"use client";

import { Wrench, Sparkles, MessageSquare, Info } from "lucide-react";
import { RARITY_COLORS, RARITY_LABEL, getItemFigure, formatItemName } from "@/lib/baseline";
import type { ToolboxResult } from "@/lib/luck";
import { RARITY_ORDER } from "@/lib/stats";

interface Props {
  toolbox: ToolboxResult | null;
}

function formatOddsPercent(pct: number): string {
  if (pct === 0) return "0%";
  if (pct >= 1) return `${pct.toFixed(1)}%`;
  if (pct >= 0.01) return `${pct.toFixed(2)}%`;
  return `${pct.toFixed(3)}%`;
}

export default function ToolboxLuckCard({ toolbox }: Props) {
  if (!toolbox || toolbox.opens === 0) return null;

  const score = toolbox.luckScore ?? 50;
  const isGreat = score >= 60;
  const isMid = score >= 40 && score < 60;
  const toneClass = isGreat ? "luck-great" : isMid ? "luck-mid" : "luck-poor";
  const toneTextClass = isGreat ? "great" : isMid ? "mid" : "poor";

  const prodDelta = toolbox.actualProduction - toolbox.expectedProduction;
  const rows = RARITY_ORDER.filter(
    (r) => (toolbox.observed[r] ?? 0) > 0 || (toolbox.expected[r] ?? 0) > 0,
  );

  const bestImg = toolbox.bestDrop ? getItemFigure(toolbox.bestDrop.itemCode) : null;
  const worstImg = toolbox.worstDrop ? getItemFigure(toolbox.worstDrop.itemCode) : null;

  return (
    <div
      className={`score-overview-card ${toneClass}`}
      style={{
        marginTop: "8px",
        marginBottom: "24px",
      }}
    >
      {/* Card Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "18px",
          paddingBottom: "16px",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <img
            src="/figures/toolbox.webp"
            alt="Toolbox"
            style={{ width: "48px", height: "48px", objectFit: "contain" }}
          />
          <div>
            <h3 style={{ fontSize: "19px", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <span>Toolbox Luck Score</span>
              <span className="case-rate-badge">toolbox · Separate Score</span>
            </h3>
            <div style={{ fontSize: "13px", color: "var(--text-muted)" }}>
              {toolbox.opens.toLocaleString()} Toolbox openings · Non-tradable tools (scored by Production rolls)
            </div>
          </div>
        </div>

        <span className={`verdict-badge ${toneTextClass}`}>
          <Sparkles size={14} />
          <span>{toolbox.verdict}</span>
        </span>
      </div>

      {/* Hero Dial & Non-Tradable Strategy Explanation */}
      <div className="score-hero-row" style={{ marginBottom: "20px" }}>
        <div className="score-dial">
          <div className={`score-number ${toneTextClass}`}>
            {toolbox.luckScore !== null ? score.toFixed(0) : "—"}
          </div>
          <div className="score-sublabel">Toolbox Score (0 - 100)</div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
            50 = Exact Production average
          </div>
        </div>

        <div className="verdict-info">
          <h3 className="verdict-headline">{toolbox.verdictHeadline}</h3>
          <p className="verdict-summary">
            {toolbox.opens.toLocaleString()} Toolboxes opened yielding{" "}
            <strong>{toolbox.actualProduction.toLocaleString()} total Production</strong>{" "}
            ({prodDelta >= 0 ? `+${prodDelta.toFixed(1)}` : prodDelta.toFixed(1)} vs{" "}
            {toolbox.expectedProduction.toFixed(1)} expected from official odds).
          </p>

          {/* Non-Tradable Strategy Callout + Feedback Invitation */}
          <div
            style={{
              marginTop: "12px",
              padding: "10px 14px",
              borderRadius: "8px",
              background: "rgba(245, 158, 11, 0.08)",
              border: "1px solid rgba(245, 158, 11, 0.25)",
              fontSize: "12px",
              color: "#fde68a",
              lineHeight: "1.5",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
              <Info size={15} style={{ flexShrink: 0, marginTop: "2px", color: "#fbbf24" }} />
              <div>
                <strong>Why is Toolbox scored separately?</strong> Tools are <strong>non-tradable</strong> on
                the WarEra marketplace and scrap values are not exact, so there is no Gold market price to include
                in your main Gear Score. Instead, this separate score simulates your actual{" "}
                <strong>rolled Production skill points</strong> against official Toolbox odds (35% Common · 37%
                Uncommon · 20% Rare · 6.5% Epic · 1.3% Leg · 0.2% Mythic).
                <div style={{ marginTop: "5px", color: "#cbd5e1", display: "flex", alignItems: "center", gap: "6px" }}>
                  <MessageSquare size={12} color="#60a5fa" style={{ flexShrink: 0 }} />
                  <span>
                    Have feedback or ideas for Toolbox scoring?{" "}
                    <a
                      href="https://github.com/icemduru/WarEra-Luck/issues"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "#93c5fd", textDecoration: "underline", fontWeight: 600 }}
                    >
                      Open an issue on GitHub
                    </a>
                    !
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="luck-meter-track" style={{ marginTop: "14px" }}>
            <div
              className={`luck-meter-fill ${toneTextClass}`}
              style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
            />
          </div>
          <div className="luck-meter-labels">
            <span>0 (Cursed)</span>
            <span>25 (Cold)</span>
            <span>50 (Expected)</span>
            <span>75 (Lucky)</span>
            <span>100 (Blessed)</span>
          </div>
        </div>
      </div>

      {/* Rarity Distribution Bars */}
      <div style={{ marginBottom: "22px" }}>
        <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-muted)", marginBottom: "12px" }}>
          Tool Rarity Distribution (Your Actual Pulls vs Official Toolbox Odds)
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {rows.map((rarity) => {
            const got = toolbox.observed[rarity] ?? 0;
            const exp = toolbox.expected[rarity] ?? 0;
            const share = toolbox.opens ? (got / toolbox.opens) * 100 : 0;
            const expShare = toolbox.opens ? (exp / toolbox.opens) * 100 : 0;
            const color = RARITY_COLORS[rarity] || "#94a3b8";

            return (
              <div
                key={rarity}
                style={{
                  display: "grid",
                  gridTemplateColumns: "110px 1fr 140px",
                  alignItems: "center",
                  gap: "14px",
                  fontSize: "13px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span
                    style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      background: color,
                      boxShadow: `0 0 6px ${color}`,
                    }}
                  />
                  <span style={{ fontWeight: 600, color: "#f1f5f9" }}>{RARITY_LABEL[rarity]}</span>
                </div>

                <div
                  style={{
                    position: "relative",
                    height: "12px",
                    background: "rgba(255, 255, 255, 0.05)",
                    borderRadius: "999px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${Math.min(100, share)}%`,
                      background: color,
                      borderRadius: "999px",
                      transition: "width 0.4s ease",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      bottom: 0,
                      left: `${Math.min(100, expShare)}%`,
                      width: "2px",
                      background: "#fff",
                      boxShadow: "0 0 4px #000",
                    }}
                    title={`Published expected: ${formatOddsPercent(expShare)} (~${exp.toFixed(2)} pulls in ${toolbox.opens} opens)`}
                  />
                </div>

                <div
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    textAlign: "right",
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "8px",
                  }}
                >
                  <span style={{ color: "#f8fafc", fontWeight: 600 }}>
                    {got} <span style={{ color: "var(--text-muted)", fontSize: "11px" }}>({formatOddsPercent(share)})</span>
                  </span>
                  <span style={{ color: "var(--text-dim)", fontSize: "11px" }}>
                    exp {formatOddsPercent(expShare)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Toolbox Metrics Mini Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: "12px",
          paddingTop: "16px",
          borderTop: "1px solid var(--border-subtle)",
        }}
      >
        <div style={{ background: "rgba(11, 15, 23, 0.6)", padding: "12px 14px", borderRadius: "8px" }}>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>Total Production Rolled</div>
          <div style={{ fontSize: "17px", fontWeight: 700, fontFamily: "monospace", color: "#fbbf24" }}>
            +{toolbox.actualProduction.toFixed(0)} Prod
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-dim)" }}>
            ~{toolbox.avgProductionPerBox.toFixed(2)} Prod/box average
          </div>
        </div>

        <div style={{ background: "rgba(11, 15, 23, 0.6)", padding: "12px 14px", borderRadius: "8px" }}>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>Expected Production (Odds)</div>
          <div style={{ fontSize: "17px", fontWeight: 700, fontFamily: "monospace", color: "#f8fafc" }}>
            {toolbox.expectedProduction.toFixed(1)} Prod
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-dim)" }}>
            ~{toolbox.expectedAvgProductionPerBox.toFixed(2)} Prod/box expected
          </div>
        </div>

        <div style={{ background: "rgba(11, 15, 23, 0.6)", padding: "12px 14px", borderRadius: "8px" }}>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>Production Luck Difference</div>
          <div
            style={{
              fontSize: "17px",
              fontWeight: 700,
              fontFamily: "monospace",
              color: prodDelta >= 0 ? "#34d399" : "#f87171",
            }}
          >
            {prodDelta >= 0 ? "+" : ""}{prodDelta.toFixed(1)} Prod
          </div>
          <div style={{ fontSize: "11px", color: prodDelta >= 0 ? "#34d399" : "#f87171" }}>
            {prodDelta >= 0 ? "Above expected Production" : "Below expected Production"}
          </div>
        </div>

        <div style={{ background: "rgba(11, 15, 23, 0.6)", padding: "12px 14px", borderRadius: "8px" }}>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>High-Tier Tools (Epic+)</div>
          <div style={{ fontSize: "17px", fontWeight: 700, fontFamily: "monospace", color: "#c084fc" }}>
            {toolbox.rarePlusActual}
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-dim)" }}>
            Expected: ~{toolbox.rarePlusExpected.toFixed(1)} pulls
          </div>
        </div>
      </div>

      {/* Monte Carlo Simulation */}
      {toolbox.simulation && (
        <div
          style={{
            marginTop: "12px",
            padding: "10px 14px",
            borderRadius: "8px",
            background: "rgba(168, 85, 247, 0.08)",
            border: "1px solid rgba(168, 85, 247, 0.25)",
            fontSize: "12px",
            lineHeight: 1.5,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#e9d5ff", fontWeight: 600 }}>
              <Wrench size={14} color="#c084fc" />
              <span>Production Monte Carlo Simulation ({toolbox.simulation.simulationsCount.toLocaleString()} virtual runs):</span>
            </div>
            <div style={{ fontFamily: "monospace", color: "#c084fc", fontWeight: 700 }}>
              {toolbox.simulation.simulatedPercentile}th Percentile Rank
            </div>
          </div>
          <div style={{ marginTop: "6px", color: "#d8b4fe", fontSize: "11px", display: "flex", flexWrap: "wrap", gap: "14px" }}>
            <span><strong>Mean Expected:</strong> {toolbox.simulation.expectedProduction.toFixed(1)} Prod</span>
            <span><strong>Median:</strong> {toolbox.simulation.medianProduction.toFixed(1)} Prod</span>
            <span><strong>80% Typical Range:</strong> [{toolbox.simulation.p10Production.toFixed(1)} – {toolbox.simulation.p90Production.toFixed(1)}] Prod</span>
          </div>
        </div>
      )}

      {/* Best & Worst Pull Footer */}
      {(toolbox.bestDrop || toolbox.worstDrop) && (
        <div
          style={{
            marginTop: "16px",
            fontSize: "12px",
            color: "var(--text-muted)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          {toolbox.bestDrop && (
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span>👑 Best Tool:</span>
              {bestImg && (
                <img src={bestImg} alt="" style={{ width: "18px", height: "18px", objectFit: "contain" }} />
              )}
              <strong style={{ color: "#fbbf24" }}>{formatItemName(toolbox.bestDrop.itemCode)}</strong>
              <span>({toolbox.bestDrop.rarity}) ·</span>
              <strong style={{ color: "#34d399", fontFamily: "monospace" }}>
                +{toolbox.bestDrop.productionValue ?? 0} Production
              </strong>
            </div>
          )}
          {toolbox.worstDrop && (
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span>Lowest:</span>
              {worstImg && (
                <img src={worstImg} alt="" style={{ width: "16px", height: "16px", objectFit: "contain" }} />
              )}
              <span style={{ color: "#cbd5e1", fontWeight: 600 }}>
                {formatItemName(toolbox.worstDrop.itemCode)}
              </span>
              <span>(+{toolbox.worstDrop.productionValue ?? 0} Production)</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
