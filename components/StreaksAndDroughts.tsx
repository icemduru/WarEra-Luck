"use client";

import { Flame, Droplets, Zap, ShieldAlert, Sparkles } from "lucide-react";
import type { StreaksAnalysis } from "@/lib/luck";

interface Props {
  streaks: StreaksAnalysis;
}

export default function StreaksAndDroughts({ streaks }: Props) {
  return (
    <div className="streaks-grid">
      {/* Current Dry Spell */}
      <div className="streak-card">
        <div className="streak-icon-wrap" style={{ background: "rgba(59, 130, 246, 0.12)", borderColor: "rgba(59, 130, 246, 0.3)" }}>
          <Droplets size={22} color="#60a5fa" />
        </div>
        <div className="streak-info">
          <div className="streak-k">Current Dry Spell</div>
          <div className="streak-v">{streaks.currentDrySpell.toLocaleString()} boxes</div>
          <div className="streak-sub">
            {streaks.currentDrySpell > streaks.avgBoxesPerRarePlus
              ? "Running longer than usual without a Rare+"
              : "Active drop interval is normal"}
          </div>
        </div>
      </div>

      {/* Worst Drought */}
      <div className="streak-card">
        <div className="streak-icon-wrap" style={{ background: "rgba(239, 68, 68, 0.12)", borderColor: "rgba(239, 68, 68, 0.3)" }}>
          <ShieldAlert size={22} color="#f87171" />
        </div>
        <div className="streak-info">
          <div className="streak-k">Longest Cold Drought</div>
          <div className="streak-v">{streaks.maxDrySpell.toLocaleString()} boxes</div>
          <div className="streak-sub">
            Worst continuous streak without a Rare, Epic or Mythic
          </div>
        </div>
      </div>

      {/* Best Lucky Run */}
      <div className="streak-card">
        <div className="streak-icon-wrap" style={{ background: "rgba(245, 158, 11, 0.12)", borderColor: "rgba(245, 158, 11, 0.3)" }}>
          <Flame size={22} color="#fbbf24" />
        </div>
        <div className="streak-info">
          <div className="streak-k">Best Lucky Burst</div>
          <div className="streak-v">
            {streaks.bestLuckyRun.rareCount} Rare+ in {streaks.bestLuckyRun.windowSize} boxes
          </div>
          <div className="streak-sub">
            Average: 1 Rare+ every {streaks.avgBoxesPerRarePlus} boxes (exp: {streaks.expectedAvgBoxesPerRarePlus})
          </div>
        </div>
      </div>
    </div>
  );
}
