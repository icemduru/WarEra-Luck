"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import HeroIntro from "@/components/HeroIntro";
import SearchBox from "@/components/SearchBox";
import PlayerHeaderCard from "@/components/PlayerHeaderCard";
import LuckTrajectoryChart from "@/components/LuckTrajectoryChart";
import StreaksAndDroughts from "@/components/StreaksAndDroughts";
import CaseBreakdownPanel from "@/components/CaseBreakdownPanel";
import HistoryExplorer from "@/components/HistoryExplorer";
import ItemMatrix from "@/components/ItemMatrix";
import MathExplainer from "@/components/MathExplainer";
import type { FullLuckReport } from "@/lib/luck";
import type { PlayerSearchResult, OpenCaseTx } from "@/lib/warera";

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
   * Paging logic optimized for Vercel & Netlify Free Mode.
   * If user provided a key, fetches directly from api2.warera.io (open CORS).
   * If using default key, fetches page-by-page via /api/history.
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

      const allTransactions: OpenCaseTx[] = [];
      let cursor: string | undefined = undefined;
      const pageSize = 100;
      const safetyLimit = 50000; // Analyzes all boxes (up to 50,000 safety ceiling)
      let pageCount = 0;
      const careerExpected = selectedPlayer?.casesOpenedCount ?? null;

      const usingDirectKey = apiKey.trim().length > 0;

      while (allTransactions.length < safetyLimit) {
        if (careerExpected && careerExpected > 0) {
          const pct = Math.min(92, Math.round((allTransactions.length / careerExpected) * 85) + 10);
          setProgressPercent(pct);
          setProgressText(
            `Reading all case openings: ${allTransactions.length.toLocaleString()} / ${careerExpected.toLocaleString()} (${pct}%)...`,
          );
        } else {
          setProgressPercent(Math.min(92, 10 + pageCount * 3));
          setProgressText(
            `Reading all case openings: ${allTransactions.length.toLocaleString()} boxes read so far...`,
          );
        }

        let batch: OpenCaseTx[] = [];
        let nextCursor: string | undefined = undefined;

        if (usingDirectKey) {
          // Direct client call to WarEra API with open CORS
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

          if (!resp.ok) {
            if (resp.status === 403) throw new Error("WarEra rejected your API key. Check profile settings.");
            throw new Error(`WarEra API error (${resp.status})`);
          }

          const data = await resp.json();
          const first = Array.isArray(data) ? data[0] : data;
          if (first?.error) throw new Error(first.error.message ?? "WarEra error");
          batch = (first?.result?.data?.items ?? []) as OpenCaseTx[];
          nextCursor = first?.result?.data?.nextCursor;
        } else {
          // Chunked fetch through lightweight serverless route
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

          if (!resp.ok) {
            const errData = await resp.json().catch(() => ({}));
            throw new Error(errData.error || `Server error (${resp.status})`);
          }

          const data = await resp.json();
          batch = (data.items ?? []) as OpenCaseTx[];
          nextCursor = data.nextCursor;
        }

        pageCount++;
        if (!batch.length) break;
        allTransactions.push(...batch);

        if (!nextCursor || batch.length === 0) break;
        cursor = nextCursor;

        // Rate limit friendly delay (200 requests/minute limit -> 90ms gap)
        await new Promise((r) => setTimeout(r, 90));
      }

      if (!allTransactions.length) {
        throw new Error(
          "No case openings found for this account in public history. Confirm the username or ensure cases were opened.",
        );
      }

      setProgressText(`Computing statistical metrics for ${allTransactions.length.toLocaleString()} drops...`);
      setProgressPercent(95);

      // Analyze classified transactions on server with live prices & config
      const analyzeResp = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          apiKey: apiKey || undefined,
          player: targetPlayerId,
          transactions: allTransactions,
        }),
      });

      if (!analyzeResp.ok) {
        const errData = await analyzeResp.json().catch(() => ({}));
        throw new Error(errData.error || "Analysis failed.");
      }

      const result = await analyzeResp.json();
      setReport(result.report);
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
        {report && report.totalOpens < 300 && (
          <div className="alert-box warn">
            <span style={{ fontSize: "18px" }}>⚖️</span>
            <div>
              <strong>Preliminary sample size:</strong> This account only has{" "}
              {report.totalOpens.toLocaleString()} case openings on record. The Law of Large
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
            <StreaksAndDroughts streaks={report.streaks} />

            {/* Case Breakdown Panels */}
            {report.boxes.map((box) => (
              <CaseBreakdownPanel key={box.box} box={box} />
            ))}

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
            WarEra Luck Inspector is an open-source statistical tool engineered for the WarEra gaming community.
            All probability models are verified against live on-chain game data and in-game published drop tables.
          </p>
          <p className="footer-disclaimer">
            Not officially affiliated with WarEra.io. All game assets, logos and names belong to their respective creators.
          </p>
        </footer>
      </main>
    </>
  );
}
