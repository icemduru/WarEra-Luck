"use client";

import { useState, useMemo } from "react";
import {
  Search,
  Filter,
  Grid,
  List,
  Layers,
  Download,
  Calendar,
  Sparkles,
  Shield,
  Zap,
} from "lucide-react";
import { RARITY_COLORS, RARITY_LABEL, getItemFigure, formatItemName } from "@/lib/baseline";
import type { DetailedOpening } from "@/lib/luck";
import OrderBookModal from "./OrderBookModal";

interface Props {
  history: DetailedOpening[];
}

type ViewMode = "table" | "sessions";

export default function HistoryExplorer({ history }: Props) {
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBox, setSelectedBox] = useState("all");
  const [selectedRarity, setSelectedRarity] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "value_desc" | "value_asc">("newest");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [page, setPage] = useState(1);
  const pageSize = 50;

  // Filter & Sort
  const filtered = useMemo(() => {
    let result = [...history];

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter(
        (o) =>
          o.itemCode.toLowerCase().includes(q) ||
          formatItemName(o.itemCode).toLowerCase().includes(q) ||
          o.box.toLowerCase().includes(q) ||
          (o.skills && Object.keys(o.skills).some((k) => k.toLowerCase().includes(q))),
      );
    }

    if (selectedBox !== "all") {
      result = result.filter((o) => o.box === selectedBox);
    }

    if (selectedRarity !== "all") {
      result = result.filter((o) => o.rarity === selectedRarity);
    }

    if (selectedType !== "all") {
      if (selectedType === "gear") {
        result = result.filter((o) => o.itemType !== "tool" && o.box !== "toolbox");
      } else if (selectedType === "tool") {
        result = result.filter((o) => o.itemType === "tool" || o.box === "toolbox");
      }
    }

    const scoreMetric = (o: DetailedOpening) =>
      o.goldValue > 0 ? o.goldValue : (o.productionValue ?? 0);

    if (sortBy === "newest") {
      result.sort((a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime());
    } else if (sortBy === "oldest") {
      result.sort((a, b) => new Date(a.openedAt).getTime() - new Date(b.openedAt).getTime());
    } else if (sortBy === "value_desc") {
      result.sort((a, b) => scoreMetric(b) - scoreMetric(a));
    } else if (sortBy === "value_asc") {
      result.sort((a, b) => scoreMetric(a) - scoreMetric(b));
    }

    return result;
  }, [history, searchTerm, selectedBox, selectedRarity, selectedType, sortBy]);

  // Pagination
  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  // Group into sessions (openings within 15 minutes of each other)
  const sessions = useMemo(() => {
    if (!history.length) return [];
    const sorted = [...history].sort(
      (a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime(),
    );

    const groups: {
      id: string;
      startTime: string;
      endTime: string;
      items: DetailedOpening[];
      totalScraps: number;
      totalGold: number;
      totalProduction: number;
      rareCount: number;
    }[] = [];

    let currentGroup: DetailedOpening[] = [];

    for (let i = 0; i < sorted.length; i++) {
      const item = sorted[i];
      if (currentGroup.length === 0) {
        currentGroup.push(item);
      } else {
        const prevTime = new Date(currentGroup[currentGroup.length - 1].openedAt).getTime();
        const curTime = new Date(item.openedAt).getTime();
        const diffMinutes = Math.abs(prevTime - curTime) / (1000 * 60);

        if (diffMinutes <= 15) {
          currentGroup.push(item);
        } else {
          groups.push(buildSessionGroup(currentGroup));
          currentGroup = [item];
        }
      }
    }

    if (currentGroup.length > 0) {
      groups.push(buildSessionGroup(currentGroup));
    }

    return groups;
  }, [history]);

  function buildSessionGroup(items: DetailedOpening[]) {
    const totalScraps = items.reduce((s, o) => s + o.scrapValue, 0);
    const totalGold = items.reduce((s, o) => s + o.goldValue, 0);
    const totalProduction = items.reduce((s, o) => s + (o.productionValue ?? 0), 0);
    const rareCount = items.filter((o) => o.isRarePlus).length;
    return {
      id: items[0].id,
      startTime: items[items.length - 1].openedAt,
      endTime: items[0].openedAt,
      items,
      totalScraps: Math.round(totalScraps),
      totalGold: Number(totalGold.toFixed(2)),
      totalProduction,
      rareCount,
    };
  }


  // Export CSV
  function exportCSV() {
    const headers = ["ID", "Box", "ItemCode", "Quantity", "Rarity", "ItemType", "ScrapValue", "GoldValue", "Production", "Date", "Skills"];
    const rows = filtered.map((o) => [
      o.id,
      o.box,
      o.itemCode,
      o.quantity,
      o.rarity,
      o.itemType ?? "",
      o.scrapValue.toFixed(1),
      o.goldValue.toFixed(2),
      o.productionValue !== undefined ? String(o.productionValue) : "",
      o.openedAt,
      o.skills ? JSON.stringify(o.skills).replace(/"/g, '""') : "",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => `"${r.join('","')}"`)].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `warera_drops_history.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="history-section">
      <div className="card-title-row">
        <div className="card-title">
          <Layers size={19} color="#a855f7" />
          <span>Detailed History Explorer</span>
          <span className="case-rate-badge" style={{ marginLeft: "8px" }}>
            {filtered.length.toLocaleString()} Drops
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {/* View mode switcher */}
          <div className="view-mode-tabs">
            <button
              type="button"
              className={`view-mode-btn ${viewMode === "table" ? "active" : ""}`}
              onClick={() => setViewMode("table")}
              title="Compact Table View"
            >
              <List size={13} />
              <span>Table</span>
            </button>
            <button
              type="button"
              className={`view-mode-btn ${viewMode === "sessions" ? "active" : ""}`}
              onClick={() => setViewMode("sessions")}
              title="Grouped Opening Sessions"
            >
              <Calendar size={13} />
              <span>Sessions</span>
            </button>
          </div>


          <button
            type="button"
            onClick={exportCSV}
            className="chip-btn"
            style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}
            title="Download CSV of this filtered history"
          >
            <Download size={12} />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Toolbar & Filters */}
      <div className="history-toolbar">
        <div className="filter-group">
          {/* Search */}
          <div style={{ position: "relative" }}>
            <input
              type="text"
              placeholder="Search drop or stat..."
              className="search-mini"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
            />
          </div>

          {/* Box filter */}
          <select
            className="filter-select"
            value={selectedBox}
            onChange={(e) => {
              setSelectedBox(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Boxes</option>
            <option value="case1">Green Case (case1)</option>
            <option value="case2">Elite Case (case2)</option>
            <option value="toolbox">Toolbox (toolbox)</option>
          </select>

          {/* Rarity filter */}
          <select
            className="filter-select"
            value={selectedRarity}
            onChange={(e) => {
              setSelectedRarity(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Rarities</option>
            <option value="mythic">Mythic</option>
            <option value="legendary">Legendary</option>
            <option value="epic">Epic</option>
            <option value="rare">Rare</option>
            <option value="uncommon">Uncommon</option>
            <option value="common">Common</option>
          </select>

          {/* Type filter */}
          <select
            className="filter-select"
            value={selectedType}
            onChange={(e) => {
              setSelectedType(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Drop Types</option>
            <option value="gear">Equipment & Weapons</option>
            <option value="tool">Tools (Production)</option>
          </select>

          {/* Sort By */}
          <select
            className="filter-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="value_desc">Highest Value</option>
            <option value="value_asc">Lowest Value</option>
          </select>
        </div>

        {/* Count summary */}
        <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
          Showing {(page - 1) * pageSize + 1} -{" "}
          {Math.min(page * pageSize, filtered.length)} of {filtered.length}
        </div>
      </div>

      {/* VIEW MODE: TABLE */}
      {viewMode === "table" && (
        <div className="compact-table-wrap">
          <table className="compact-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Box</th>
                <th>Quantity</th>
                <th>Rarity</th>
                <th>Rolled Skills</th>
                <th>Market Value (Gold)</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((drop) => {
                const color = RARITY_COLORS[drop.rarity] || "#94a3b8";
                const figureImg = getItemFigure(drop.itemCode);
                const isTool = drop.itemType === "tool" || drop.box === "toolbox";

                return (
                  <tr key={drop.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        {figureImg ? (
                          <img
                            src={figureImg}
                            alt=""
                            style={{ width: "22px", height: "22px", objectFit: "contain" }}
                          />
                        ) : null}
                        {isTool ? (
                          <span
                            style={{ fontWeight: 700, color: "#f8fafc" }}
                            title="Non-tradable tool (Toolbox drop)"
                          >
                            {formatItemName(drop.itemCode)}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSelectedItem(drop.itemCode)}
                            style={{
                              background: "none",
                              border: "none",
                              padding: 0,
                              cursor: "pointer",
                              fontWeight: 700,
                              color: "#f8fafc",
                              textAlign: "left",
                              textDecoration: "underline",
                            }}
                            title={`Click to inspect live market orders & sales for ${formatItemName(drop.itemCode)}`}
                          >
                            {formatItemName(drop.itemCode)}
                          </button>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="case-rate-badge">{drop.box}</span>
                    </td>
                    <td>×{drop.quantity}</td>
                    <td>
                      <span style={{ color, fontWeight: 600 }}>{RARITY_LABEL[drop.rarity]}</span>
                    </td>
                    <td>
                      {drop.skills && Object.keys(drop.skills).length > 0 ? (
                        <span style={{ fontFamily: "monospace", fontSize: "11px", color: "#93c5fd" }}>
                          {Object.entries(drop.skills)
                            .map(([k, v]) => `${k}+${v}`)
                            .join(", ")}
                        </span>
                      ) : (
                        <span style={{ color: "#475569" }}>—</span>
                      )}
                    </td>
                    <td>
                      <div style={{ fontFamily: "monospace", fontSize: "13px" }}>
                        {isTool ? (
                          <div>
                            <span style={{ color: "#34d399", fontWeight: 700 }}>
                              +{drop.productionValue ?? 0} Prod
                            </span>
                            <div style={{ fontSize: "10px", color: "var(--text-dim)" }}>
                              Non-tradable
                            </div>
                          </div>
                        ) : (
                          <span style={{ color: "#fbbf24", fontWeight: 700 }}>
                            +{drop.goldValue.toFixed(2)} Gold
                          </span>
                        )}
                      </div>
                    </td>

                    <td style={{ color: "#94a3b8", fontSize: "12px" }}>
                      {formatDate(drop.openedAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "8px",
                marginTop: "20px",
              }}
            >
              <button
                type="button"
                className="chip-btn"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="chip-btn"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* VIEW MODE: SESSIONS */}
      {viewMode === "sessions" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {sessions.slice(0, 15).map((session, sIdx) => (
            <div
              key={session.id}
              style={{
                background: "rgba(15, 23, 42, 0.7)",
                border: "1px solid var(--border-subtle)",
                borderRadius: "var(--radius-md)",
                padding: "16px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px",
                  marginBottom: "12px",
                  paddingBottom: "8px",
                  borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
                }}
              >
                <div>
                  <strong style={{ fontSize: "14px", color: "#f8fafc" }}>
                    Opening Session #{sessions.length - sIdx}
                  </strong>
                  <span style={{ fontSize: "12px", color: "var(--text-dim)", marginLeft: "8px" }}>
                    {formatDate(session.startTime)}
                  </span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "12px" }}>
                  <span>
                    <strong>{session.items.length}</strong> boxes
                  </span>
                  {session.rareCount > 0 && (
                    <span style={{ color: "#a855f7", fontWeight: 700 }}>
                      ✨ {session.rareCount} Rare+ Pull{session.rareCount > 1 ? "s" : ""}
                    </span>
                  )}
                  {session.totalGold > 0 && (
                    <span style={{ color: "#fbbf24", fontWeight: 700, fontFamily: "monospace" }}>
                      +{session.totalGold.toFixed(1)} Gold
                    </span>
                  )}
                  {session.totalProduction > 0 && (
                    <span style={{ color: "#34d399", fontWeight: 700, fontFamily: "monospace" }}>
                      +{session.totalProduction} Prod
                    </span>
                  )}
                </div>
              </div>

              {/* Session Drops Mini Bar */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {session.items.map((drop) => {
                  const color = RARITY_COLORS[drop.rarity] || "#94a3b8";
                  const figureImg = getItemFigure(drop.itemCode);
                  const isTool = drop.itemType === "tool" || drop.box === "toolbox";
                  return (
                    <div
                      key={drop.id}
                      onClick={() => {
                        if (!isTool) setSelectedItem(drop.itemCode);
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "4px 8px",
                        borderRadius: "6px",
                        background: "rgba(11, 15, 23, 0.8)",
                        border: `1px solid ${drop.isRarePlus ? color : "rgba(255, 255, 255, 0.06)"}`,
                        fontSize: "12px",
                        cursor: isTool ? "default" : "pointer",
                      }}
                      title={
                        isTool
                          ? `${formatItemName(drop.itemCode)} (${drop.rarity}) · +${drop.productionValue ?? 0} Production (Non-tradable)`
                          : `Click to view live orders: ${formatItemName(drop.itemCode)} (${drop.rarity})`
                      }
                    >
                      {figureImg && (
                        <img
                          src={figureImg}
                          alt=""
                          style={{ width: "16px", height: "16px", objectFit: "contain" }}
                        />
                      )}
                      <span style={{ color: drop.isRarePlus ? color : "#cbd5e1", fontWeight: 600 }}>
                        {formatItemName(drop.itemCode)}
                      </span>
                      {drop.quantity > 1 && (
                        <span style={{ color: "#94a3b8", fontSize: "10px" }}>×{drop.quantity}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <OrderBookModal
        itemCode={selectedItem}
        onClose={() => setSelectedItem(null)}
      />
    </div>
  );
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}
