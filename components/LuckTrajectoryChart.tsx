"use client";

import { useState } from "react";
import { TrendingUp, Activity } from "lucide-react";
import type { TrajectoryPoint } from "@/lib/luck";
import { formatItemName } from "@/lib/baseline";

interface Props {
  trajectory: TrajectoryPoint[];
}

export default function LuckTrajectoryChart({ trajectory }: Props) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (!trajectory || trajectory.length < 2) {
    return null;
  }

  const width = 800;
  const height = 220;
  const padding = { top: 20, right: 30, bottom: 30, left: 60 };

  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  const maxVal = Math.max(
    ...trajectory.map((p) => Math.max(p.cumActual, p.cumExpected)),
    100,
  );
  const minVal = 0;

  const pointsCount = trajectory.length;

  const getX = (idx: number) => padding.left + (idx / (pointsCount - 1)) * innerWidth;
  const getY = (val: number) =>
    padding.top + innerHeight - ((val - minVal) / (maxVal - minVal)) * innerHeight;

  // Actual Path
  const actualPath = trajectory
    .map((p, i) => `${i === 0 ? "M" : "L"} ${getX(i).toFixed(1)} ${getY(p.cumActual).toFixed(1)}`)
    .join(" ");

  // Expected Path (dashed line)
  const expectedPath = trajectory
    .map((p, i) => `${i === 0 ? "M" : "L"} ${getX(i).toFixed(1)} ${getY(p.cumExpected).toFixed(1)}`)
    .join(" ");

  // Area under actual
  const areaPath = `${actualPath} L ${getX(pointsCount - 1).toFixed(1)} ${getY(0).toFixed(1)} L ${getX(0).toFixed(1)} ${getY(0).toFixed(1)} Z`;

  const hoveredPoint = hoverIndex !== null ? trajectory[hoverIndex] : null;

  return (
    <div className="chart-card">
      <div className="card-title-row">
        <div className="card-title">
          <Activity size={18} color="#3b82f6" />
          <span>Cumulative Luck Trajectory (Market Gold Yield Over Time)</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "16px", fontSize: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "12px", height: "3px", background: "#3b82f6", display: "inline-block" }} />
            <span style={{ color: "#cbd5e1" }}>Actual Market Value Pulled (Gold)</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "12px", height: "2px", background: "#f59e0b", display: "inline-block", borderTop: "2px dashed #f59e0b" }} />
            <span style={{ color: "#94a3b8" }}>Expected Market Baseline (Gold)</span>
          </div>
        </div>
      </div>

      <div className="chart-container" style={{ position: "relative" }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: "100%", height: "100%", overflow: "visible" }}
          onMouseLeave={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padding.top + innerHeight * (1 - ratio);
            const val = Math.round(minVal + ratio * (maxVal - minVal));
            return (
              <g key={ratio}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={width - padding.right}
                  y2={y}
                  stroke="rgba(255, 255, 255, 0.06)"
                  strokeDasharray="4 4"
                />
                <text
                  x={padding.left - 8}
                  y={y + 4}
                  fill="#64748b"
                  fontSize="10"
                  textAnchor="end"
                  fontFamily="monospace"
                >
                  {val >= 1000 ? `${(val / 1000).toFixed(1)}k G` : `${val} G`}
                </text>
              </g>
            );
          })}

          {/* Area */}
          <path d={areaPath} fill="url(#areaGradient)" />

          {/* Expected Line (Baseline) */}
          <path
            d={expectedPath}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="1.8"
            strokeDasharray="4 4"
            opacity="0.8"
          />

          {/* Actual Line */}
          <path
            d={actualPath}
            fill="none"
            stroke="#3b82f6"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Hover hit points */}
          {trajectory.map((p, i) => {
            const x = getX(i);
            const y = getY(p.cumActual);
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={hoverIndex === i ? 6 : p.isRarePlus ? 3.5 : 2}
                fill={p.isRarePlus ? "#a855f7" : "#3b82f6"}
                stroke="#fff"
                strokeWidth={hoverIndex === i ? 2 : 0}
                style={{ cursor: "pointer", transition: "r 0.15s ease" }}
                onMouseEnter={() => setHoverIndex(i)}
              />
            );
          })}
        </svg>

        {/* Hover Tooltip */}
        {hoveredPoint && hoverIndex !== null && (
          <div
            style={{
              position: "absolute",
              top: "10px",
              left: `${Math.min(85, Math.max(15, (hoverIndex / pointsCount) * 100))}%`,
              transform: "translateX(-50%)",
              background: "#111827",
              border: "1px solid rgba(59, 130, 246, 0.4)",
              borderRadius: "8px",
              padding: "10px 14px",
              fontSize: "12px",
              pointerEvents: "none",
              boxShadow: "0 10px 25px rgba(0,0,0,0.6)",
              zIndex: 20,
              minWidth: "190px",
            }}
          >
            <div style={{ color: "#94a3b8", marginBottom: "4px" }}>
              Opening #{hoveredPoint.index}
            </div>
            <div style={{ fontWeight: 700, color: "#fbbf24", fontFamily: "monospace", fontSize: "13px" }}>
              {hoveredPoint.cumActual.toFixed(1)} Gold accumulated
            </div>
            <div style={{ fontSize: "11px", color: "var(--text-dim)", marginBottom: "2px" }}>
              Expected: {hoveredPoint.cumExpected.toFixed(1)} Gold
            </div>
            <div style={{ fontWeight: 600, color: hoveredPoint.delta >= 0 ? "#34d399" : "#f87171" }}>
              {hoveredPoint.delta >= 0
                ? `+${hoveredPoint.delta.toFixed(1)} Gold ahead of odds`
                : `${hoveredPoint.delta.toFixed(1)} Gold below odds`}
            </div>
            <div style={{ color: "#cbd5e1", marginTop: "4px", fontSize: "11px" }}>
              Drop: <span style={{ fontWeight: 600 }}>{formatItemName(hoveredPoint.itemCode)}</span> ({hoveredPoint.rarity})
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
