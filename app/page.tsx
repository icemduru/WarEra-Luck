"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import HeroIntro from "@/components/HeroIntro";
import SearchBox from "@/components/SearchBox";
import PlayerHeaderCard from "@/components/PlayerHeaderCard";
import LuckTrajectoryChart from "@/components/LuckTrajectoryChart";
import StreaksAndDroughts from "@/components/StreaksAndDroughts";
import CaseBreakdownPanel from "@/components/CaseBreakdownPanel";
import ToolboxLuckCard from "@/components/ToolboxLuckCard";
import HistoryExplorer from "@/components/HistoryExplorer";
import ItemMatrix from "@/components/ItemMatrix";
import MathExplainer from "@/components/MathExplainer";
import {
  classifyTransaction,
  analyzePlayerHistory,
  type DetailedOpening,
  type FullLuckReport,
  type ValueModel,
} from "@/lib/luck";
import type { PlayerSearchResult, OpenCaseTx, GameConfig, UserProfile } from "@/lib/warera";

export default function Home() {
  const [apiKey, setApiKey] = useState("");
  const [query, setQuery] = useState("");
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerSearchResult | null>(null);

  const [hasDefaultKey, setHasDefaultKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [progressPercent, setProgressPercent] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<FullLuckReport | null>(null);

  // Check if default key is configured on server
  useEffect(() => {
    fetch("/api/config")
      .then((res) => res.json())
      .then((data) => setHasDefaultKey(Boolean(data.hasDefaultKey)))
      .catch(() => setHasDefaultKey(false));
  }, []);

  // Handle URL paste or manual typing
  function handleQueryChange(text: string) {
    setQuery(text);
    const urlMatch = text.match(/([a-f0-9]{24})/i);
    if (urlMatch && /warera\.io/i.test(text)) {
      setSelectedPlayer({
        id: urlMatch[1].toLowerCase(),
        username: text,
        level: null,
        casesOpenedCount: null,
      });
    } else if (/^[a-f0-9]{24}$/i.test(text.trim())) {
      setSelectedPlayer({
        id: text.trim().toLowerCase(),
        username: text.trim(),
        level: null,
        casesOpenedCount: null,
      });
    } else {
      setSelectedPlayer(null);
    }
  }

  /**
   * High-capacity paging & analysis engine.
   * Fetches lightweight market context once, then classifies and analyzes
   * all openings directly in the client to bypass Vercel's 4.5MB payload & 10s execution limits.
   */
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setProgressPercent(5);
    setProgressText("Resolving player details...");

    let targetPlayerId = selectedPlayer?.id ? selectedPlayer.id.trim() : "";
    const rawInput = query.trim();

    try {
      // 1. If we don't have a 24-character ObjectId yet, resolve username first
      if (!/^[a-f0-9]{24}$/i.test(targetPlayerId)) {
        if (/^[a-f0-9]{24}$/i.test(rawInput)) {
          targetPlayerId = rawInput.toLowerCase();
        } else {
          // Resolve username via /api/search
          const searchResp = await fetch("/api/search", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ query: rawInput, apiKey: apiKey || undefined }),
          });
          const searchData = await searchResp.json();
          const list: PlayerSearchResult[] = searchData.players ?? [];
          if (!list.length) {
            throw new Error(`Could not find a WarEra player named "${rawInput}". Please check spelling.`);
          }
          // Pick exact match if possible, otherwise first candidate
          const exact = list.find((p) => p.username.toLowerCase() === rawInput.toLowerCase());
          const chosen = exact ?? list[0];
          targetPlayerId = chosen.id;
          setSelectedPlayer(chosen);
        }
      }

      setProgressText("Loading live market prices & item catalog...");
      setProgressPercent(10);

      // 2. Fetch lightweight market context (game config, live item prices, user profile)
      const marketResp = await fetch("/api/market-data", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          apiKey: apiKey || undefined,
          playerId: targetPlayerId,
        }),
      });

      if (!marketResp.ok) {
        const errData = await marketResp.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to load live market data.");
      }

      const marketData = await marketResp.json();
      const config: GameConfig = marketData.config;
      const values: ValueModel = marketData.values;
      const profile: UserProfile | null = marketData.profile ?? selectedPlayer;

      const classified: DetailedOpening[] = [];
      let cursor: string | undefined = undefined;
      const pageSize = 100;
      const safetyLimit = 50000;
      let pageCount = 0;
      const careerExpected = profile?.casesOpenedCount ?? selectedPlayer?.casesOpenedCount ?? null;
      const usingDirectKey = apiKey.trim().length > 0;

      while (classified.length < safetyLimit) {
        if (careerExpected && careerExpected > 0 && classified.length < careerExpected) {
          const pct = Math.min(92, Math.round((classified.length / careerExpected) * 85) + 8);
          setProgressPercent(pct);
          setProgressText(
            `Reading on-chain openings: ${classified.length.toLocaleString()} boxes scanned (${pct}%)...`,
          );
        } else {
          setProgressPercent(95);
          setProgressText(
            `Reading on-chain openings: ${classified.length.toLocaleString()} boxes scanned (scanning latest drops)...`,
          );
        }

        let batch: OpenCaseTx[] = [];
        let nextCursor: string | undefined = undefined;
        let retries = 0;

        while (retries < 3) {
          try {
            if (usingDirectKey) {
              const payload: Record<string, unknown> = {
                transactionType: "openCase",
                userId: targetPlayerId,
                limit: pageSize,
                ...(cursor ? { cursor } : {}),
              };
              const url = `https://api2.warera.io/trpc/transaction.getPaginatedTransactions?batch=1&input=${encodeURIComponent(
                JSON.stringify({ 0: payload }),
              )}`;

              const resp = await fetch(url, {
                headers: {
                  accept: "*/*",
                  "content-type": "application/json",
                  origin: "https://app.warera.io",
                  "x-api-key": apiKey.trim(),
                },
              });

              if (resp.status === 429) {
                setProgressText("WarEra rate limit encountered. Pausing 2.5s before continuing...");
                await new Promise((r) => setTimeout(r, 2500));
                retries++;
                continue;
              }

              if (!resp.ok) {
                if (resp.status === 403) throw new Error("WarEra rejected your API key. Check profile settings.");
                throw new Error(`WarEra API error (${resp.status})`);
              }

              const data = await resp.json();
              const first = Array.isArray(data) ? data[0] : data;
              if (first?.error) throw new Error(first.error.message ?? "WarEra error");
              batch = (first?.result?.data?.items ?? []) as OpenCaseTx[];
              nextCursor = first?.result?.data?.nextCursor;
              break;
            } else {
              const resp = await fetch("/api/history", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                  apiKey: apiKey || undefined,
                  userId: targetPlayerId,
                  cursor,
                  limit: pageSize,
                }),
              });

              if (resp.status === 429) {
                setProgressText("WarEra rate limit encountered. Pausing 2.5s before continuing...");
                await new Promise((r) => setTimeout(r, 2500));
                retries++;
                continue;
              }

              if (!resp.ok) {
                const errData = await resp.json().catch(() => ({}));
                throw new Error(errData.error || `Server error (${resp.status})`);
              }

              const data = await resp.json();
              batch = (data.items ?? []) as OpenCaseTx[];
              nextCursor = data.nextCursor;
              break;
            }
          } catch (fetchErr: unknown) {
            if (retries >= 2) throw fetchErr;
            retries++;
            await new Promise((r) => setTimeout(r, 1500));
          }
        }

        pageCount++;
        if (!batch.length) break;

        // Classify immediately on the fly to save memory and eliminate upload payload
        for (const tx of batch) {
          const drop = classifyTransaction(tx, config, values);
          if (drop) classified.push(drop);
        }

        if (!nextCursor || batch.length === 0) break;
        cursor = nextCursor;

        // Small gap between calls to stay well within 200 req/min limit
        await new Promise((r) => setTimeout(r, 80));
      }

      if (!classified.length) {
        throw new Error(
          "No case openings found for this account in public history. Confirm the username or ensure cases were opened.",
        );
      }

      setProgressText(`Computing statistical metrics for ${classified.length.toLocaleString()} drops...`);
      setProgressPercent(98);

      // Instant client-side analysis: zero 4.5MB payload limit, zero 10s server timeout!
      // Yield to let the progress update render
      await new Promise((r) => setTimeout(r, 40));
      const finalReport = analyzePlayerHistory(targetPlayerId, classified, profile, values);

      setReport(finalReport);
      setProgressPercent(100);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setLoading(false);
      setProgressText(null);
      setProgressPercent(null);
    }
  }

  return (
    <>
      <div className="bg-ambient" />

      <main className="main-container">
        {/* Navbar */}
        <Navbar
          hasDefaultKey={hasDefaultKey}
          usingCustomKey={apiKey.trim().length > 0}
        />

        {/* Hero Section */}
        <HeroIntro />

        {/* Search Box */}
        <SearchBox
          apiKey={apiKey}
          onApiKeyChange={setApiKey}
          query={query}
          onQueryChange={handleQueryChange}
          selectedPlayer={selectedPlayer}
          onSelectPlayer={setSelectedPlayer}
          onSubmit={onSubmit}
          loading={loading}
          progressText={progressText}
          progressPercent={progressPercent}
          hasDefaultKey={hasDefaultKey}
        />

        {/* Error Alert */}
        {error && (
          <div className="alert-box error">
            <span style={{ fontSize: "18px" }}>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* Small Sample Warning */}
        {report && report.totalOpens > 0 && report.totalOpens < 300 && (
          <div className="alert-box warn">
            <span style={{ fontSize: "18px" }}>⚖️</span>
            <div>
              <strong>Preliminary sample size:</strong> This account only has{" "}
              {report.totalOpens.toLocaleString()} Gear Case openings on record. The Law of Large
              Numbers requires ~300 openings for variance to settle into a conclusive verdict.
            </div>
          </div>
        )}

        {/* REPORT SECTION */}
        {report && (
          <div>
            {/* Player Header & Luck Dial */}
            <PlayerHeaderCard report={report} />

            {/* Interactive Cumulative Trajectory Chart */}
            <LuckTrajectoryChart trajectory={report.trajectory} />

            {/* Streaks & Droughts Analytics */}
            {report.totalOpens > 0 && <StreaksAndDroughts streaks={report.streaks} />}

            {/* Case Breakdown Panels (Green & Elite) */}
            {report.boxes.map((box) => (
              <CaseBreakdownPanel key={box.box} box={box} />
            ))}

            {/* Separate Toolbox Luck Score */}
            <ToolboxLuckCard toolbox={report.toolboxReport} />

            {/* Detailed Openings History Explorer */}
            <HistoryExplorer history={report.history} />

            {/* Loot Collection Matrix */}
            <ItemMatrix items={report.itemSummaries} />

            {/* Mathematical Transparency Accordion */}
            <MathExplainer />
          </div>
        )}

        {/* Footer */}
        <footer className="app-footer">
          <p>
            WarEra Luck Inspector is an open-source statistical analytics engine built for the WarEra.io gaming community.
            All probability models are verified against live on-chain game data and in-game published drop tables.
          </p>
          <p style={{ marginTop: "6px" }}>
            <a
              href="https://github.com/icemduru/WarEra-Luck"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#93c5fd", textDecoration: "underline" }}
            >
              GitHub Repository
            </a>
            {" · "}
            <a
              href="https://github.com/icemduru/WarEra-Luck/issues"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#93c5fd", textDecoration: "underline" }}
            >
              Report Bugs &amp; Feedback
            </a>
          </p>
          <p className="footer-disclaimer">
            Not officially affiliated with WarEra.io. All game assets, logos and names belong to their respective creators.
          </p>
        </footer>
      </main>
    </>
  );
}
