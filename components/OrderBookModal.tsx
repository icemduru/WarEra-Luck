"use client";

import { useEffect, useState } from "react";
import { X, TrendingUp, ShoppingBag, History, Sparkles, Loader2 } from "lucide-react";
import { getItemFigure, formatItemName } from "@/lib/baseline";
import type { MarketTransactionItem } from "@/lib/warera";

interface Order {
  price: number;
  quantity: number;
  user?: string;
  offerAt?: string;
}

interface OrderBookData {
  buyOrders?: Order[];
  sellOrders?: Order[];
}

interface Props {
  itemCode: string | null;
  onClose: () => void;
  apiKey?: string;
}

export default function OrderBookModal({ itemCode, onClose, apiKey }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderBook, setOrderBook] = useState<OrderBookData | null>(null);
  const [transactions, setTransactions] = useState<MarketTransactionItem[]>([]);
  const [meanPrice, setMeanPrice] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"orders" | "transactions">("orders");

  useEffect(() => {
    if (!itemCode) return;
    setLoading(true);
    setError(null);
    setOrderBook(null);
    setTransactions([]);
    setMeanPrice(null);

    const url = `/api/orders?itemCode=${encodeURIComponent(itemCode)}${apiKey ? `&apiKey=${encodeURIComponent(apiKey)}` : ""}`;
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((res) => {
        if (res.error) throw new Error(res.error);
        setOrderBook(res.orders || {});
        setTransactions(res.recentTransactions || []);
        setMeanPrice(res.meanPrice ?? null);
        // If order book has no bids or asks, default to recent transactions tab
        const hasOrders = (res.orders?.buyOrders?.length ?? 0) > 0 || (res.orders?.sellOrders?.length ?? 0) > 0;
        if (!hasOrders && (res.recentTransactions?.length ?? 0) > 0) {
          setActiveTab("transactions");
        } else {
          setActiveTab("orders");
        }
      })
      .catch((err) => {
        setError(err.message || "Failed to load market data");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [itemCode, apiKey]);

  if (!itemCode) return null;

  const figure = getItemFigure(itemCode);
  const buyOrders = orderBook?.buyOrders || [];
  const sellOrders = orderBook?.sellOrders || [];
  const bestBid = buyOrders.length > 0 ? buyOrders[0].price : null;
  const bestAsk = sellOrders.length > 0 ? sellOrders[0].price : null;
  const spread = bestBid && bestAsk ? (bestAsk - bestBid).toFixed(3) : null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.75)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: "16px",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "#0b1220",
          border: "1px solid rgba(255, 255, 255, 0.15)",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "650px",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.7)",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          maxHeight: "88vh",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: "18px 24px",
            borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "rgba(15, 23, 42, 0.6)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {figure ? (
              <img
                src={figure}
                alt={formatItemName(itemCode)}
                style={{ width: "38px", height: "38px", objectFit: "contain" }}
              />
            ) : (
              <div style={{ fontSize: "28px" }}>📦</div>
            )}
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <h3 style={{ fontSize: "18px", fontWeight: 700, color: "#f8fafc", margin: 0 }}>
                  {formatItemName(itemCode)}
                </h3>
                {meanPrice !== null && (
                  <span
                    style={{
                      fontSize: "12px",
                      background: "rgba(16, 185, 129, 0.15)",
                      color: "#34d399",
                      border: "1px solid rgba(16, 185, 129, 0.3)",
                      padding: "2px 8px",
                      borderRadius: "6px",
                      fontFamily: "monospace",
                      fontWeight: 700,
                    }}
                  >
                    Avg: {meanPrice} Gold
                  </span>
                )}
              </div>
              <div style={{ fontSize: "12px", color: "#94a3b8" }}>
                Live WarEra Market API (/tradingOrder & /transaction)
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: "#94a3b8",
              cursor: "pointer",
              padding: "4px",
              borderRadius: "6px",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Selector */}
        <div
          style={{
            display: "flex",
            background: "rgba(11, 15, 23, 0.5)",
            borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
            padding: "0 24px",
          }}
        >
          <button
            onClick={() => setActiveTab("orders")}
            style={{
              background: "none",
              border: "none",
              borderBottom: activeTab === "orders" ? "2px solid #38bdf8" : "2px solid transparent",
              color: activeTab === "orders" ? "#38bdf8" : "#94a3b8",
              padding: "12px 16px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <TrendingUp size={15} />
            <span>Order Book ({buyOrders.length + sellOrders.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("transactions")}
            style={{
              background: "none",
              border: "none",
              borderBottom: activeTab === "transactions" ? "2px solid #f59e0b" : "2px solid transparent",
              color: activeTab === "transactions" ? "#fbbf24" : "#94a3b8",
              padding: "12px 16px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <History size={15} />
            <span>Recent Market Sales ({transactions.length})</span>
          </button>
        </div>

        {/* Modal Content */}
        <div style={{ padding: "20px 24px", overflowY: "auto", flex: 1 }}>
          {loading && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "40px", gap: "10px", color: "#94a3b8" }}>
              <Loader2 size={24} className="animate-spin" />
              <span>Fetching live market depth and recent sales...</span>
            </div>
          )}

          {error && (
            <div style={{ padding: "16px", background: "rgba(239, 68, 68, 0.15)", border: "1px solid rgba(239, 68, 68, 0.3)", borderRadius: "8px", color: "#fca5a5", fontSize: "13px" }}>
              Error: {error}
            </div>
          )}

          {!loading && !error && activeTab === "orders" && (
            <div>
              {/* Summary Strip */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: "12px",
                  marginBottom: "20px",
                }}
              >
                <div style={{ background: "rgba(16, 185, 129, 0.1)", border: "1px solid rgba(16, 185, 129, 0.25)", padding: "10px 14px", borderRadius: "8px" }}>
                  <div style={{ fontSize: "11px", color: "#6ee7b7" }}>Best Bid (Buy)</div>
                  <div style={{ fontSize: "16px", fontWeight: 700, color: "#34d399", fontFamily: "monospace" }}>
                    {bestBid !== null ? `${bestBid.toFixed(3)} G` : "None"}
                  </div>
                </div>

                <div style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.25)", padding: "10px 14px", borderRadius: "8px" }}>
                  <div style={{ fontSize: "11px", color: "#fca5a5" }}>Best Ask (Sell)</div>
                  <div style={{ fontSize: "16px", fontWeight: 700, color: "#f87171", fontFamily: "monospace" }}>
                    {bestAsk !== null ? `${bestAsk.toFixed(3)} G` : "None"}
                  </div>
                </div>

                <div style={{ background: "rgba(148, 163, 184, 0.1)", border: "1px solid rgba(148, 163, 184, 0.25)", padding: "10px 14px", borderRadius: "8px" }}>
                  <div style={{ fontSize: "11px", color: "#cbd5e1" }}>Spread</div>
                  <div style={{ fontSize: "16px", fontWeight: 700, color: "#e2e8f0", fontFamily: "monospace" }}>
                    {spread !== null ? `${spread} G` : "—"}
                  </div>
                </div>
              </div>

              {/* Bids vs Asks */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#34d399", marginBottom: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
                    <TrendingUp size={14} />
                    <span>Top Bids ({buyOrders.length})</span>
                  </div>
                  {buyOrders.length === 0 ? (
                    <div style={{ fontSize: "12px", color: "#64748b" }}>No active buy orders.</div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      {buyOrders.slice(0, 8).map((order, i) => (
                        <div
                          key={i}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: "12px",
                            fontFamily: "monospace",
                            padding: "6px 8px",
                            background: "rgba(16, 185, 129, 0.05)",
                            borderRadius: "4px",
                          }}
                        >
                          <span style={{ color: "#34d399", fontWeight: 700 }}>{order.price.toFixed(3)} G</span>
                          <span style={{ color: "#94a3b8" }}>{order.quantity.toLocaleString()} units</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#f87171", marginBottom: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
                    <ShoppingBag size={14} />
                    <span>Top Asks ({sellOrders.length})</span>
                  </div>
                  {sellOrders.length === 0 ? (
                    <div style={{ fontSize: "12px", color: "#64748b" }}>No active sell orders.</div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      {sellOrders.slice(0, 8).map((order, i) => (
                        <div
                          key={i}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: "12px",
                            fontFamily: "monospace",
                            padding: "6px 8px",
                            background: "rgba(239, 68, 68, 0.05)",
                            borderRadius: "4px",
                          }}
                        >
                          <span style={{ color: "#f87171", fontWeight: 700 }}>{order.price.toFixed(3)} G</span>
                          <span style={{ color: "#94a3b8" }}>{order.quantity.toLocaleString()} units</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {!loading && !error && activeTab === "transactions" && (
            <div>
              <div style={{ fontSize: "12px", color: "#94a3b8", marginBottom: "12px" }}>
                Actual completed sales for <strong>{formatItemName(itemCode)}</strong> on WarEra marketplace:
              </div>

              {transactions.length === 0 ? (
                <div style={{ padding: "30px", textAlign: "center", color: "#64748b", fontSize: "13px" }}>
                  No recent marketplace transactions found for {formatItemName(itemCode)}.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  {transactions.map((tx, idx) => (
                    <div
                      key={tx.id || idx}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "8px 12px",
                        background: "rgba(15, 23, 42, 0.5)",
                        border: "1px solid rgba(255, 255, 255, 0.06)",
                        borderRadius: "6px",
                        fontSize: "12px",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span style={{ color: "#fbbf24", fontWeight: 700, fontFamily: "monospace", fontSize: "13px" }}>
                            {tx.unitPrice.toFixed(2)} Gold
                          </span>
                          {tx.quantity > 1 && (
                            <span style={{ color: "#94a3b8" }}>×{tx.quantity}</span>
                          )}
                        </div>
                        {tx.skills && Object.keys(tx.skills).length > 0 && (
                          <div style={{ color: "#93c5fd", fontFamily: "monospace", fontSize: "11px", marginTop: "2px" }}>
                            {Object.entries(tx.skills).map(([k, v]) => `${k}+${v}`).join(", ")}
                          </div>
                        )}
                      </div>

                      <div style={{ fontSize: "11px", color: "#64748b", textAlign: "right" }}>
                        {tx.date ? new Date(tx.date).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "Recent"}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Foot */}
        <div
          style={{
            padding: "12px 24px",
            borderTop: "1px solid rgba(255, 255, 255, 0.08)",
            display: "flex",
            justifyContent: "flex-end",
            background: "rgba(15, 23, 42, 0.4)",
          }}
        >
          <button
            onClick={onClose}
            className="chip-btn"
            style={{ padding: "6px 16px", fontSize: "12px" }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
