"use client";

import { Trophy, Shield, Coins, Sparkles, AlertCircle, CheckCircle } from "lucide-react";
import type { FullLuckReport } from "@/lib/luck";

interface Props {
  report: FullLuckReport;
}

export default function PlayerHeaderCard({ report }: { report: FullLuckReport }) {
  const score = report.luckScore ?? 50;
  const isGreat = score >= 60;
  const isMid = score >= 40 && score < 60;
  const toneClass = isGreat ? "luck-great" : isMid ? "luck-mid" : "luck-poor";
  const toneTextClass = isGreat ? "great" : isMid ? "mid" : "poor";

  const scrapSurplus = Math.round(report.totalValue - report.totalExpectedValue);
  const rareCount = report.boxes.reduce((s, b) => s + b.rarePlusActual, 0);
  const rareExpected = report.boxes.reduce((s, b) => s + b.rarePlusExpected, 0);
  const greenBox = report.boxes.find((b) => b.box === "case1");
  const eliteBox = report.boxes.find((b) => b.box === "case2");
  const woodenBox = report.boxes.find((b) => b.box === "woodenCase");
  const gearOpens = (greenBox?.opens ?? 0) + (eliteBox?.opens ?? 0);
  const woodenOpens = woodenBox?.opens ?? 0;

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
              {report.profile?.casesOpenedCount !== null && report.profile?.casesOpenedCount !== undefined && (
                <span
                  className="player-badge rank"
                  title="In-game profile leaderboard strictly counts Gear Cases (Green & Elite cases). It completely ignores Wooden Cases."
                >
                  <Trophy size={11} style={{ display: "inline", marginRight: "3px" }} />
                  {report.profile.casesOpenedCount.toLocaleString()} Gear Cases in Profile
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
          <div className="score-sublabel">Luck Score (0 - 100)</div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
            50 = Exact statistical average
          </div>
        </div>

        <div className="verdict-info">
          <h3 className="verdict-headline">{report.verdictHeadline}</h3>
          <p className="verdict-summary">{report.summary}</p>

          {/* Wooden case notice callout if present */}
          {woodenOpens > 0 && (
            <div
              style={{
                marginTop: "12px",
                padding: "8px 12px",
                borderRadius: "6px",
                background: "rgba(59, 130, 246, 0.08)",
                border: "1px solid rgba(59, 130, 246, 0.2)",
                fontSize: "12px",
                color: "#93c5fd",
                lineHeight: "1.45",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Shield size={14} style={{ flexShrink: 0, color: "#60a5fa" }} />
              <span>
                <strong>Profile vs. On-Chain History:</strong> WarEra’s in-game profile ranking stat (<em>{report.profile?.casesOpenedCount?.toLocaleString() ?? gearOpens.toLocaleString()}</em>) strictly counts <strong>Gear Cases</strong> ({greenBox?.opens.toLocaleString() ?? 0} Green{eliteBox ? `, ${eliteBox.opens} Elite` : ""}) and completely ignores Wooden Cases. On-chain transaction records include all <strong>{report.totalOpens.toLocaleString()}</strong> openings ({gearOpens.toLocaleString()} Gear + {woodenOpens.toLocaleString()} Wooden Cases).
              </span>
            </div>
          )}

          {/* Luck meter gauge */}
          <div className="luck-meter-track" style={{ marginTop: woodenOpens > 0 ? "12px" : "14px" }}>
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

      {/* Stat Tiles Grid */}
      <div className="stat-tiles-grid">
        <div className="stat-tile">
          <div className="stat-tile-label">Total Openings Analyzed</div>
          <div className="stat-tile-value">{report.totalOpens.toLocaleString()}</div>
          <div className="stat-tile-sub">
            {woodenOpens > 0
              ? `${gearOpens.toLocaleString()} Gear (${greenBox?.opens.toLocaleString() ?? 0} Green) + ${woodenOpens.toLocaleString()} Wooden`
              : "All boxes analyzed (100% complete)"}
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
          <div className="stat-tile-label">Rare+ Drops (Epic, Leg, Mythic)</div>
          <div className="stat-tile-value">{rareCount.toLocaleString()}</div>
          <div className="stat-tile-sub">
            Expected: ~{rareExpected.toFixed(0)} pulls
          </div>
        </div>
      </div>
    </div>
  );
}
