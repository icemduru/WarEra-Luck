"use client";

import { ExternalLink, Dices } from "lucide-react";

interface Props {
  hasDefaultKey: boolean;
  usingCustomKey: boolean;
}

export default function Navbar({ hasDefaultKey, usingCustomKey }: Props) {
  return (
    <nav className="navbar">
      <a href="/" className="nav-brand">
        <div className="nav-logo-badge">
          <Dices size={24} color="#f59e0b" />
        </div>
        <div>
          <div className="nav-title">
            WarEra <span>Luck</span>
          </div>
        </div>
      </a>

      <div className="nav-actions">
        <a
          href="https://api2.warera.io/docs/#/"
          target="_blank"
          rel="noopener noreferrer"
          className="nav-btn"
        >
          <span>WarEra API</span>
          <ExternalLink size={13} />
        </a>
      </div>
    </nav>
  );
}
