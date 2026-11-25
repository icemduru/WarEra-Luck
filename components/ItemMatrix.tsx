"use client";

import { useState } from "react";
import { Package, ExternalLink } from "lucide-react";
import { RARITY_COLORS, RARITY_LABEL, getItemFigure, formatItemName } from "@/lib/baseline";
import type { ItemSummary } from "@/lib/luck";
import OrderBookModal from "./OrderBookModal";

interface Props {
  items: ItemSummary[];
}

export default function ItemMatrix({ items }: Props) {
  const [selectedItem, setSelectedItem] = useState<string | null>(null);

  if (!items || !items.length) return null;

  return (
    <>
      <div
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border-card)",
          borderRadius: "var(--radius-xl)",
          padding: "26px",
          marginBottom: "32px",
          backdropFilter: "blur(14px)",
        }}
      >
        <div className="card-title-row">
          <div className="card-title">
            <Package size={18} color="#10b981" />
            <span>Loot Collection Matrix ({items.length} Unique Items Pulled)</span>
          </div>
          <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
            Click any tradable gear item to view live WarEra order book
          </div>
        </div>

        <div className="matrix-grid">
          {items.map((item) => {
            const color = RARITY_COLORS[item.rarity] || "#94a3b8";
            const figureImg = getItemFigure(item.code);
            const isTool = item.itemType === "tool";

            return (
              <div
                key={item.code}
                className="matrix-item-card"
                onClick={() => {
                  if (!isTool) setSelectedItem(item.code);
                }}
                style={{
                  cursor: isTool ? "default" : "pointer",
                  position: "relative",
                  borderColor:
                    item.rarity === "epic" || item.rarity === "legendary" || item.rarity === "mythic"
                      ? color
                      : "var(--border-subtle)",
                }}
                title={
                  isTool
                    ? `${formatItemName(item.code)} (Non-tradable Toolbox drop)`
                    : `Click to check live market orders for ${formatItemName(item.code)}`
                }
              >
                {figureImg ? (
                  <img src={figureImg} alt={formatItemName(item.code)} className="matrix-thumb" />
                ) : (
                  <div style={{ width: "48px", height: "48px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "24px" }}>
                    📦
                  </div>
                )}
                <div className="matrix-name">{formatItemName(item.code)}</div>
                <div className="matrix-count">
                  {item.count > 1 ? `${item.count}×` : "1×"}
                  {item.totalQuantity > item.count && (
                    <span style={{ fontSize: "11px", color: "#94a3b8", marginLeft: "3px" }}>
                      ({item.totalQuantity.toLocaleString()} total)
                    </span>
                  )}
                </div>
                <div className="matrix-rarity" style={{ color, fontWeight: 600 }}>
                  {RARITY_LABEL[item.rarity]}
                </div>

                {/* Real Market Value in Gold, or Best Production Roll for Non-Tradable Tools */}
                <div style={{ fontSize: "11px", marginTop: "3px" }}>
                  {isTool ? (
                    <div>
                      <span style={{ color: "#34d399", fontWeight: 700, fontFamily: "monospace" }}>
                        {typeof item.topSkills?.production === "number"
                          ? `Best: +${item.topSkills.production} Prod`
                          : "Tool"}
                      </span>
                      <div style={{ fontSize: "10px", color: "var(--text-dim)" }}>
                        Non-tradable
                      </div>
                    </div>
                  ) : (
                    <div>
                      <span style={{ color: "#fbbf24", fontWeight: 700, fontFamily: "monospace" }}>
                        {item.totalGoldValue.toFixed(1)} Gold
                      </span>
                      <div style={{ fontSize: "10px", color: "var(--text-dim)" }}>
                        ~{(item.totalGoldValue / (item.totalQuantity || 1)).toFixed(2)} G/ea
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

        </div>
      </div>

      <OrderBookModal
        itemCode={selectedItem}
        onClose={() => setSelectedItem(null)}
      />
    </>
  );
}

