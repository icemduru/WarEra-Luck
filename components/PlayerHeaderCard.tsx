"use client";

import { Trophy, Wrench, Coins, Sparkles } from "lucide-react";
import type { FullLuckReport } from "@/lib/luck";

interface Props {
  report: FullLuckReport;
}

export default function PlayerHeaderCard({ report }: Props) {
  const score = report.luckScore ?? 50;
  const isGreat = score >= 60;
  const isMid = score >= 40 && score < 60;
  const toneClass = isGreat ? "luck-great" : isMid ? "luck-mid" : "luck-poor";
  const toneTextClass = isGreat ? "great" : isMid ? "mid" : "poor";

  const rareCount = report.boxes.reduce((s, b) => s + b.rarePlusActual, 0);
  const rareExpected = report.boxes.reduce((s, b) => s + b.rarePlusExpected, 0);
  const greenBox = report.boxes.find((b) => b.box === "case1");
  const eliteBox = report.boxes.find((b) => b.box === "case2");
  const gearOpens = (greenBox?.opens ?? 0) + (eliteBox?.opens ?? 0);
  const toolboxOpens = report.toolboxReport?.opens ?? 0;

  return (
    <div className={`score-overview-card ${toneClass}`}>
      {/* Player Header */}
      <div className="player-header">
        <div className="player-info-block">
          {report.profile?.avatarUrl ? (
            <img
              src={report.profile.avatarUrl}
              alt=""
              className="player-avatar"
            />
          ) : (
            <div className="player-avatar" style={{ display: "flex", alignItems: "center", justifyContent: "center", fontSize: "24px" }}>
              ⚔️
            </div>
          )}
          <div className="player-names">
            <h2 className="player-username">
              {report.profile?.username ?? report.playerId}
            </h2>
            <div className="player-badges">
              {report.profile?.level !== null && report.profile?.level !== undefined && (
                <span className="player-badge">Lvl {report.profile.level}</span>
              )}
              {report.profile?.militaryRank !== null && report.profile?.militaryRank !== undefined && (
                <span className="player-badge">Military Rank {report.profile.militaryRank}</span>
              )}
              {gearOpens > 0 && (
                <span
                  className="player-badge rank"
                  title={
                    report.profile?.casesOpenedCount && gearOpens !== report.profile.casesOpenedCount
                      ? `WarEra leaderboard ranking snapshot: ${report.profile.casesOpenedCount.toLocaleString()} (${gearOpens - report.profile.casesOpenedCount > 0 ? `+${(gearOpens - report.profile.casesOpenedCount).toLocaleString()} opened recently since last leaderboard snapshot` : ""}). On-chain verified: ${gearOpens.toLocaleString()} Gear Cases.`
                      : "Verified on-chain Gear Cases (Green & Elite cases)."
                  }
                >
                  <Trophy size={11} style={{ display: "inline", marginRight: "3px" }} />
                  {gearOpens.toLocaleString()} Gear Cases Opened
                  {report.profile?.casesOpenedRank ? ` (Rank #${report.profile.casesOpenedRank.toLocaleString()})` : ""}
                </span>
              )}
              {toolboxOpens > 0 && (
                <span className="player-badge" title="Non-tradable Toolbox openings (scored separately below)">
                  <Wrench size={11} style={{ display: "inline", marginRight: "4px" }} />
                  {toolboxOpens.toLocaleString()} Toolboxes Opened
                </span>
              )}
            </div>
          </div>
        </div>

        <div>
          <span className={`verdict-badge ${toneTextClass}`}>
            <Sparkles size={14} />
            <span>{report.verdict}</span>
          </span>
        </div>
      </div>

      {/* Main Score Hero Dial & Verdict */}
      <div className="score-hero-row">
        <div className="score-dial">
          <div className={`score-number ${toneTextClass}`}>
            {report.luckScore !== null ? score.toFixed(0) : "—"}
          </div>
          <div className="score-sublabel">Gear Luck Score (0 - 100)</div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
            Green & Elite cases · 50 = avg
          </div>
        </div>

        <div className="verdict-info">
          <h3 className="verdict-headline">{report.verdictHeadline}</h3>
          <p className="verdict-summary">
            {report.totalOpens > 0
              ? report.summary
              : "No Green or Elite Gear Cases recorded yet. Check the separate Toolbox Luck Score section below."}
          </p>

          {toolboxOpens > 0 && (
            <div
              style={{
                marginTop: "10px",
                padding: "7px 11px",
                borderRadius: "6px",
                background: "rgba(59, 130, 246, 0.08)",
                border: "1px solid rgba(59, 130, 246, 0.2)",
                fontSize: "12px",
                color: "#93c5fd",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Wrench size={13} style={{ flexShrink: 0, color: "#60a5fa" }} />
              <span>
                <strong>Main Score = Green & Elite Cases only.</strong> Your{" "}
                <strong>{toolboxOpens.toLocaleString()} Toolbox</strong> openings are scored separately below (tools are non-tradable).
              </span>
            </div>
          )}

          {/* Luck meter gauge */}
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

          <div style={{ marginTop: "10px", fontSize: "11px", color: "var(--text-dim)", display: "flex", alignItems: "center", gap: "5px" }}>
            <Coins size={12} color="#fbbf24" style={{ flexShrink: 0 }} />
            <span>
              <strong>Live Dynamic Valuation:</strong> Luck scores update dynamically with active marketplace trading prices across WarEra item exchanges.
            </span>
          </div>
        </div>
      </div>

      {/* Stat Tiles Grid */}
      <div className="stat-tiles-grid">
        <div className="stat-tile">
          <div className="stat-tile-label">Gear Cases Analyzed</div>
          <div className="stat-tile-value">{report.totalOpens.toLocaleString()}</div>
          <div className="stat-tile-sub">
            {greenBox?.opens.toLocaleString() ?? 0} Green{eliteBox ? ` + ${eliteBox.opens.toLocaleString()} Elite` : ""}
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-tile-label">Total Market Value Received</div>
          <div className="stat-tile-value" style={{ color: "#fbbf24" }}>
            {report.totalGoldValue.toFixed(1)} Gold
          </div>
          <div className="stat-tile-sub">
            Expected odds baseline: {(report.totalExpectedGoldValue ?? 0).toFixed(1)} Gold
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-tile-label">Net Gold Profit / Deficit</div>
          {(() => {
            const goldSurplus = report.totalGoldValue - (report.totalExpectedGoldValue ?? 0);
            return (
              <>
                <div className={`stat-tile-value ${goldSurplus >= 0 ? "pos" : "neg"}`}>
                  {goldSurplus >= 0 ? `+${goldSurplus.toFixed(1)}` : goldSurplus.toFixed(1)} Gold
                </div>
                <div className={`stat-tile-sub ${goldSurplus >= 0 ? "pos" : "neg"}`}>
                  {goldSurplus >= 0 ? "Ahead of expected market odds" : "Below expected market odds"}
                </div>
              </>
            );
          })()}
        </div>

        {typeof report.totalBoxesMarketCost === "number" && report.totalBoxesMarketCost > 0 && (
          <div className="stat-tile">
            <div className="stat-tile-label" title="Total Gold you would have received if you sold all these unopened boxes on the market instead">
              Market Value (If Sold)
            </div>
            <div className="stat-tile-value" style={{ color: "#60a5fa" }}>
              {report.totalBoxesMarketCost.toFixed(1)} Gold
            </div>
            <div className="stat-tile-sub">
              If sold unopened · Informational only
            </div>
          </div>
        )}

        <div className="stat-tile">
          <div className="stat-tile-label">High-Tier Drops (Epic, Leg, Mythic)</div>
          <div className="stat-tile-value">{rareCount.toLocaleString()}</div>
          <div className="stat-tile-sub">
            Expected: ~{rareExpected.toFixed(1)} pulls
          </div>
        </div>
      </div>
    </div>
  );
}
