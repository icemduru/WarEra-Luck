"use client";

import Image from "next/image";
import { CheckCircle2, TrendingUp, Sparkles, BarChart2, Zap } from "lucide-react";

export default function HeroIntro() {
  return (
    <div>
      {/* Friendly Patch Update Notice Banner */}
      <div
        style={{
          marginBottom: "18px",
          padding: "12px 16px",
          borderRadius: "var(--radius-lg)",
          background: "linear-gradient(90deg, rgba(16, 185, 129, 0.12), rgba(59, 130, 246, 0.12))",
          border: "1px solid rgba(16, 185, 129, 0.3)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "10px",
          fontSize: "13px",
          color: "#e2e8f0",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span
            style={{
              background: "#10b981",
              color: "#052e16",
              fontWeight: 800,
              fontSize: "10px",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              padding: "3px 8px",
              borderRadius: "999px",
              flexShrink: 0,
            }}
          >
            Updated
          </span>
          <span>
            Now updated for the latest WarEra patch: retired <strong>Wooden Cases</strong> have been removed,
            and the new <strong>Toolbox</strong> now has its own dedicated Luck Score below!
          </span>
        </div>
        <span style={{ fontSize: "12px", color: "#93c5fd", fontWeight: 500 }}>
          Feedback or ideas?{" "}
          <a
            href="https://github.com/icemduru/WarEra-Luck/issues"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#93c5fd", textDecoration: "underline", fontWeight: 600 }}
          >
            Open an issue on GitHub
          </a>
        </span>
      </div>

      {/* Main Hero Banner with warluck_intro_fig.png */}
      <div className="hero-banner">
        <div className="hero-grid">
          <div className="hero-content">
            <div className="hero-pill">
              <span className="hero-pill-dot" />
              <span>WarEra RNG Transparency Engine</span>
            </div>

            <h1 className="hero-headline">
              How Lucky Were You, <span className="highlight">Really?</span>
            </h1>

            <p className="hero-subtitle">
              We ingest your on-chain box opening history directly from the WarEra API,
              cross-reference every item against published drop odds, and calculate your
              honest statistical percentile against all players opening identical boxes.
            </p>

            <div className="hero-highlights">
              <div className="hero-tag">
                <TrendingUp size={13} color="#10b981" />
                <span>Live Market Gold Math</span>
              </div>
              <div className="hero-tag">
                <BarChart2 size={13} color="#3b82f6" />
                <span>Official Odds Verification</span>
              </div>
              <div className="hero-tag">
                <Zap size={13} color="#f59e0b" />
                <span>5,000-Run Monte Carlo Simulation</span>
              </div>
            </div>
          </div>

          <div className="hero-figure-wrapper">
            <img
              src="/figures/warluck_intro_fig.png"
              alt="WarEra Luck Intro Art"
              className="hero-figure-img"
            />
          </div>
        </div>
      </div>

      {/* Case Showcase Cards */}
      <div className="cases-bar">
        <div className="case-card">
          <img
            src="/figures/case1_green_case.png"
            alt="Green Case"
            className="case-card-img"
          />
          <div className="case-card-info">
            <div className="case-card-name">
              <span>Green Case</span>
              <span className="case-rate-badge">case1</span>
            </div>
            <div className="case-card-rates">
              62% Common · 30% Unc · 7.1% Rare · 0.85% Epic · 0.04% Leg · 0.01% Mythic
            </div>
          </div>
        </div>

        <div className="case-card">
          <img
            src="/figures/case2_elite.png"
            alt="Elite Case"
            className="case-card-img"
          />
          <div className="case-card-info">
            <div className="case-card-name">
              <span>Elite Case</span>
              <span className="case-rate-badge">case2</span>
            </div>
            <div className="case-card-rates">
              50% Unc · 32% Rare · 15% Epic · 2.5% Leg · 0.5% Mythic
            </div>
          </div>
        </div>

        <div className="case-card">
          <img
            src="/figures/toolbox.webp"
            alt="Toolbox"
            className="case-card-img"
          />
          <div className="case-card-info">
            <div className="case-card-name">
              <span>Toolbox</span>
              <span className="case-rate-badge">toolbox</span>
            </div>
            <div className="case-card-rates">
              35% Common · 37% Unc · 20% Rare · 6.5% Epic · 1.3% Leg · 0.2% Mythic (Tools)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
