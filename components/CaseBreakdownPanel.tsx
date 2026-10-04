"use client";

import { useState } from "react";
import { CheckCircle2, AlertTriangle, Box as BoxIcon, Sparkles } from "lucide-react";
import { RARITY_COLORS, RARITY_LABEL, getItemFigure, formatItemName } from "@/lib/baseline";
import type { BoxResult } from "@/lib/luck";
import { RARITY_ORDER } from "@/lib/stats";
import OrderBookModal from "./OrderBookModal";

interface Props {
  box: BoxResult;
}

function formatOddsPercent(pct: number): string {
  if (pct === 0) return "0%";
  if (pct >= 1) return `${pct.toFixed(1)}%`;
  if (pct >= 0.01) return `${pct.toFixed(2)}%`;
  return `${pct.toFixed(3)}%`;
}

export default function CaseBreakdownPanel({ box }: Props) {

  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const surplus = Math.round(box.actualValue - box.expectedValue);

  const inferred = box.opens - box.exactBoxCount;

  // Case image
  const caseImg = getItemFigure(box.box) || "/figures/case1_green_case.png";

  const rows = RARITY_ORDER.filter(
    (r) => (box.observed[r] ?? 0) > 0 || (box.expected[r] ?? 0) > 0,
  );

  return (
    <div
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border-card)",
        borderRadius: "var(--radius-xl)",
        padding: "26px",
        marginBottom: "24px",
        backdropFilter: "blur(14px)",
      }}
    >
      {/* Box Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "20px",
          paddingBottom: "16px",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <img
            src={caseImg}
            alt={box.name}
            style={{ width: "48px", height: "48px", objectFit: "contain" }}
          />
          <div>
            <h3 style={{ fontSize: "18px", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
              <span>{box.name}</span>
              <span className="case-rate-badge">{box.box}</span>
            </h3>
            <div style={{ fontSize: "13px", color: "var(--text-muted)" }}>
              {box.opens.toLocaleString()} total openings
              {inferred > 0 && ` (${inferred.toLocaleString()} inferred resource drops)`}
            </div>
          </div>
        </div>

      </div>

      {/* Rarity Distribution Comparison */}
      <div style={{ marginBottom: "22px" }}>
        <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-muted)", marginBottom: "12px" }}>
          Rarity Distribution (Your Actual Pulls vs Official Odds)
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {rows.map((rarity) => {
            const got = box.observed[rarity] ?? 0;
            const exp = box.expected[rarity] ?? 0;
            const share = box.opens ? (got / box.opens) * 100 : 0;
            const expShare = box.opens ? (exp / box.opens) * 100 : 0;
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

                {/* Track */}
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
                  {/* Expected Marker tick */}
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
                    title={`Published expected: ${formatOddsPercent(expShare)} (~${exp.toFixed(2)} pulls in ${box.opens} opens)`}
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

      {/* Box Metrics Mini Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: "12px",
          marginTop: "16px",
          paddingTop: "16px",
          borderTop: "1px solid var(--border-subtle)",
        }}
      >
        <div style={{ background: "rgba(11, 15, 23, 0.6)", padding: "12px 14px", borderRadius: "8px" }}>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>What You Found</div>
          <div style={{ fontSize: "17px", fontWeight: 700, fontFamily: "monospace", color: "#fbbf24" }}>
            {box.actualGoldValue.toFixed(1)} Gold
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-dim)" }}>
            ~{(box.actualGoldValue / (box.opens || 1)).toFixed(2)} Gold/box average
          </div>
        </div>

        <div style={{ background: "rgba(11, 15, 23, 0.6)", padding: "12px 14px", borderRadius: "8px" }}>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }} title="Statistically expected reward from drops based on published probabilities and item market values">
            Usually Worth (Odds)
          </div>
          <div style={{ fontSize: "17px", fontWeight: 700, fontFamily: "monospace", color: "#f8fafc" }}>
            {box.expectedGoldValue.toFixed(1)} Gold
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-dim)" }}>
            ~{(box.expectedGoldValue / (box.opens || 1)).toFixed(2)} Gold/box expected
          </div>
        </div>

        {typeof box.boxTotalMarketCost === "number" && box.boxTotalMarketCost > 0 && (
          <div style={{ background: "rgba(11, 15, 23, 0.6)", padding: "12px 14px", borderRadius: "8px" }}>
            <div style={{ fontSize: "11px", color: "#93c5fd", marginBottom: "4px" }} title="What you would receive if you sold these unopened boxes on the market instead">
              Market Value (If Sold)
            </div>
            <div style={{ fontSize: "17px", fontWeight: 700, fontFamily: "monospace", color: "#60a5fa" }}>
              {box.boxTotalMarketCost.toFixed(1)} Gold
            </div>
            <div style={{ fontSize: "11px", color: "var(--text-dim)" }}>
              ~{box.boxMarketUnitPrice?.toFixed(2)} Gold/box on market
            </div>
          </div>
        )}

        <div style={{ background: "rgba(11, 15, 23, 0.6)", padding: "12px 14px", borderRadius: "8px" }}>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>Luck Difference</div>
          <div
            style={{
              fontSize: "17px",
              fontWeight: 700,
              fontFamily: "monospace",
              color: surplus >= 0 ? "#34d399" : "#f87171",
            }}
          >
            {(box.actualGoldValue - box.expectedGoldValue) >= 0 ? "+" : ""}{(box.actualGoldValue - box.expectedGoldValue).toFixed(1)} Gold
          </div>
          <div style={{ fontSize: "11px", color: surplus >= 0 ? "#34d399" : "#f87171" }}>
            {box.verdict}
          </div>
        </div>
      </div>

      {/* Background Monte Carlo Simulation */}
      {box.simulation && (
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
              <span>🎲</span>
              <span>Monte Carlo Simulation ({box.simulation.simulationsCount.toLocaleString()} virtual runs):</span>
            </div>
            <div style={{ fontFamily: "monospace", color: "#c084fc", fontWeight: 700 }}>
              {box.simulation.simulatedPercentile}th Percentile Rank
            </div>
          </div>
          <div style={{ marginTop: "6px", color: "#d8b4fe", fontSize: "11px", display: "flex", flexWrap: "wrap", gap: "14px" }}>
            <span><strong>Mean Expected:</strong> {box.simulation.expectedGold.toFixed(1)} Gold</span>
            <span><strong>Median:</strong> {box.simulation.medianGold.toFixed(1)} Gold</span>
            <span><strong>80% Typical Range:</strong> [{box.simulation.p10Gold.toFixed(1)} – {box.simulation.p90Gold.toFixed(1)}] Gold</span>
          </div>
          <div style={{ marginTop: "4px", fontSize: "11px", color: "#94a3b8" }}>
            {box.actualGoldValue >= box.simulation.medianGold
              ? `✨ Your pull of ${box.actualGoldValue.toFixed(1)} Gold beat ${box.simulation.simulatedPercentile}% of simulated players with this exact case count.`
              : `Your pull of ${box.actualGoldValue.toFixed(1)} Gold placed at the ${box.simulation.simulatedPercentile}th percentile of simulated players.`}
          </div>
        </div>
      )}

      {/* Box Selling Comparison Info (Informational only, not mixed with luck score) */}
      {typeof box.boxTotalMarketCost === "number" && box.boxTotalMarketCost > 0 && (
        <div
          style={{
            marginTop: "12px",
            padding: "8px 12px",
            borderRadius: "8px",
            background: "rgba(59, 130, 246, 0.06)",
            border: "1px solid rgba(59, 130, 246, 0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px",
            fontSize: "11px",
          }}
        >
          <div style={{ color: "#94a3b8" }}>
            📦 <strong>Market Value If Sold:</strong> Selling {box.opens.toLocaleString()} unopened {box.name}s at current market bid (~{box.boxMarketUnitPrice?.toFixed(2)} Gold/box) = <strong>{box.boxTotalMarketCost.toFixed(1)} Gold</strong>.
          </div>
          <div style={{ fontWeight: 600, color: (box.actualGoldValue - box.boxTotalMarketCost) >= 0 ? "#34d399" : "#f87171" }}>
            {(box.actualGoldValue - box.boxTotalMarketCost) >= 0 ? "+" : ""}{(box.actualGoldValue - box.boxTotalMarketCost).toFixed(1)} Gold by opening vs selling
          </div>
        </div>
      )}

      {/* Wooden Case Explanation Notice */}
      {box.isResourceBox && (
        <div
          style={{
            fontSize: "11px",
            color: "#cbd5e1",
            marginTop: "16px",
            padding: "8px 12px",
            background: "rgba(245, 158, 11, 0.08)",
            borderRadius: "8px",
            border: "1px solid rgba(245, 158, 11, 0.2)",
            lineHeight: 1.5,
          }}
        >
          💡 <strong>Wooden Case Rewards:</strong> Wooden Cases drop tradeable resources (steel, iron, food, ammo). Values shown are live market prices from <code>/itemTrading.getPrices</code>.
        </div>
      )}

      {/* Best & Worst Drop Footer */}
      {(box.bestDrop || box.worstDrop) && (
        <div
          style={{
            marginTop: "16px",
            fontSize: "12px",
            color: "var(--text-muted)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
          }}
        >
          {box.bestDrop && (
            <div>
              👑 Best Pull:{" "}
              <button
                type="button"
                onClick={() => setSelectedItem(box.bestDrop?.itemCode ?? null)}
                style={{
                  background: "none",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  color: "#fbbf24",
                  fontWeight: 700,
                  textDecoration: "underline",
                }}
                title="Click to inspect live WarEra market orders & recent sales"
              >
                {box.bestDrop.quantity > 1 ? `${box.bestDrop.quantity}× ` : ""}
                {formatItemName(box.bestDrop.itemCode)}
              </button>{" "}
              ({box.bestDrop.rarity}) ·{" "}
              <strong style={{ color: "#34d399", fontFamily: "monospace" }}>
                {box.bestDrop.goldValue.toFixed(2)} Gold
              </strong>
            </div>
          )}
          {box.worstDrop && (
            <div>
              Worst:{" "}
              <button
                type="button"
                onClick={() => setSelectedItem(box.worstDrop?.itemCode ?? null)}
                style={{
                  background: "none",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  color: "#94a3b8",
                  textDecoration: "underline",
                }}
                title="Click to inspect live WarEra market orders & recent sales"
              >
                {box.worstDrop.quantity > 1 ? `${box.worstDrop.quantity}× ` : ""}
                {formatItemName(box.worstDrop.itemCode)}
              </button>{" "}
              ({box.worstDrop.goldValue.toFixed(2)} Gold)
            </div>
          )}
        </div>
      )}


      <OrderBookModal
        itemCode={selectedItem}
        onClose={() => setSelectedItem(null)}
      />
    </div>
  );
}
