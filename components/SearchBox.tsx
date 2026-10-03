"use client";

import { useState, useEffect, useRef } from "react";
import { Search, Key, ShieldCheck, Flame, Loader2, Info } from "lucide-react";
import type { PlayerSearchResult } from "@/lib/warera";

interface Props {
  apiKey: string;
  onApiKeyChange: (k: string) => void;
  query: string;
  onQueryChange: (q: string) => void;
  selectedPlayer: PlayerSearchResult | null;
  onSelectPlayer: (p: PlayerSearchResult) => void;
  onSubmit: (e: React.FormEvent) => void;
  loading: boolean;
  progressText?: string | null;
  progressPercent?: number | null;
  hasDefaultKey: boolean;
}

const QUICK_TRY_PLAYERS: { name: string }[] = [
  { name: "inter" },
  { name: "Antti" },
  { name: "Kerpele" },
];

export default function SearchBox({
  apiKey,
  onApiKeyChange,
  query,
  onQueryChange,
  selectedPlayer,
  onSelectPlayer,
  onSubmit,
  loading,
  progressText,
  progressPercent,
  hasDefaultKey,
}: Props) {
  const [candidates, setCandidates] = useState<PlayerSearchResult[]>([]);
  const [openDropdown, setOpenDropdown] = useState(false);
  const [searching, setSearching] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced player search
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2 || trimmed.includes("/") || /^[a-f0-9]{24}$/i.test(trimmed)) {
      setCandidates([]);
      setOpenDropdown(false);
      return;
    }

    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

    searchTimeoutRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch("/api/search", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ query: trimmed, apiKey: apiKey || undefined }),
        });
        if (res.ok) {
          const data = await res.json();
          setCandidates(data.players ?? []);
          setOpenDropdown(Boolean(data.players?.length));
        }
      } catch {
        // silent fail
      } finally {
        setSearching(false);
      }
    }, 320);

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [query, apiKey]);

  const usingOwnKey = apiKey.trim().length > 0;

  return (
    <div className="search-card" ref={containerRef}>
      <form onSubmit={onSubmit}>
        <div className="search-grid">
          {/* Player Search Input */}
          <div className="input-group">
            <label className="input-label" htmlFor="playerQuery">
              <span>Player Username or Profile URL</span>
              {searching && <span className="input-hint">Searching WarEra...</span>}
            </label>

            <div style={{ position: "relative" }}>
              <input
                id="playerQuery"
                type="text"
                className="text-input"
                placeholder="e.g. inter, Antti, Kerpele, or profile link"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                required
              />

              {openDropdown && candidates.length > 0 && (
                <ul className="autocomplete-menu">
                  {candidates.map((player) => (
                    <li
                      key={player.id}
                      className="autocomplete-item"
                      onClick={() => {
                        onSelectPlayer(player);
                        onQueryChange(player.username);
                        setOpenDropdown(false);
                      }}
                    >
                      <div className="autocomplete-user">
                        {player.avatarUrl ? (
                          <img
                            src={player.avatarUrl}
                            alt=""
                            className="user-avatar-mini"
                          />
                        ) : (
                          <div className="user-avatar-mini" />
                        )}
                        <div>
                          <div className="autocomplete-name">{player.username}</div>
                          <div className="autocomplete-meta">
                            {player.level != null && <span>Level {player.level}</span>}
                            {player.casesOpenedCount != null && (
                              <span>· {player.casesOpenedCount.toLocaleString()} cases opened</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className="case-rate-badge">Select</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* API Key Input */}
          <div className="input-group">
            <label className="input-label" htmlFor="apiKeyInput">
              <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <Key size={13} color="#f59e0b" />
                <span>WarEra API Key (Strongly Recommended)</span>
              </span>
              <span className="input-hint">Profile &gt; Settings</span>
            </label>

            <input
              id="apiKeyInput"
              type="password"
              className="text-input"
              placeholder={hasDefaultKey ? "Paste your key: wae_... (avoids shared rate limits)" : "wae_..."}
              value={apiKey}
              onChange={(e) => onApiKeyChange(e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
          </div>
        </div>

        {/* Informative Guidance on Rate Limits & Finding the API Key */}
        <div
          style={{
            padding: "10px 14px",
            borderRadius: "8px",
            background: usingOwnKey ? "rgba(16, 185, 129, 0.1)" : "rgba(245, 158, 11, 0.12)",
            border: `1px solid ${usingOwnKey ? "rgba(16, 185, 129, 0.25)" : "rgba(245, 158, 11, 0.3)"}`,
            fontSize: "13px",
            lineHeight: "1.5",
            color: usingOwnKey ? "#a7f3d0" : "#fef08a",
            marginBottom: "18px",
            display: "flex",
            alignItems: "flex-start",
            gap: "10px",
          }}
        >
          {usingOwnKey ? (
            <ShieldCheck size={18} color="#10b981" style={{ flexShrink: 0, marginTop: "2px" }} />
          ) : (
            <Info size={18} color="#f59e0b" style={{ flexShrink: 0, marginTop: "2px" }} />
          )}
          <div>
            {usingOwnKey ? (
              <span>
                <strong>Using your personal API key:</strong> You have a full dedicated limit of <strong>200 requests per minute</strong> with zero shared throttling.
              </span>
            ) : (
              <span>
                <strong>Shared key notice:</strong> By default, this tool uses a shared API key. Because WarEra enforces a rate limit of <strong>200 requests per minute per token</strong>, shared traffic can trigger rate limits.
                We <strong>strongly suggest</strong> providing your own API key: in the game, open <strong>Profile &gt; Settings</strong>, and scroll all the way down to find your key.
              </span>
            )}
          </div>
        </div>

        {/* Options Bar: Quick Try Chips & Submit */}
        <div className="search-controls-bar">
          <div className="sample-chips">
            <span className="chip-label">Quick Try:</span>
            {QUICK_TRY_PLAYERS.map((p) => (
              <button
                key={p.name}
                type="button"
                className="chip-btn"
                onClick={() => {
                  onSelectPlayer({ id: "", username: p.name, level: null, casesOpenedCount: null });
                  onQueryChange(p.name);
                }}
              >
                <Flame size={12} color="#f59e0b" style={{ display: "inline", marginRight: "4px" }} />
                {p.name}
              </button>
            ))}
          </div>

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Reading History...</span>
              </>
            ) : (
              <>
                <Search size={18} />
                <span>Inspect Luck</span>
              </>
            )}
          </button>
        </div>

        {/* Real-time Progress Bar */}
        {loading && (
          <div className="progress-card">
            <div className="progress-header">
              <span>{progressText || "Reading transactions from WarEra feed..."}</span>
              {progressPercent != null && <span>{Math.round(progressPercent)}%</span>}
            </div>
            <div className="progress-bar-track">
              <div
                className="progress-bar-fill"
                style={{ width: `${progressPercent ?? 30}%` }}
              />
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
