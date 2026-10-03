"use client";

import Image from "next/image";
import { CheckCircle2, TrendingUp, Sparkles, BarChart2, Zap } from "lucide-react";

export default function HeroIntro() {
  return (
    <div>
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
                <span>Live Scrap-Equivalence Math</span>
              </div>
              <div className="hero-tag">
                <BarChart2 size={13} color="#3b82f6" />
                <span>Chi-Square Odds Verification</span>
              </div>
              <div className="hero-tag">
                <Zap size={13} color="#f59e0b" />
                <span>Full Rolled Stats & History Feed</span>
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
            src="/figures/woodenCase.png"
            alt="Wooden Case"
            className="case-card-img"
          />
          <div className="case-card-info">
            <div className="case-card-name">
              <span>Wooden Case</span>
              <span className="case-rate-badge">resources</span>
            </div>
            <div className="case-card-rates">
              65% Common · 20% Unc · 13% Rare · 2% Epic (Resource Stacks)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
