import raw from "@/data/baseline.json";
import type { Rarity } from "./stats";

export interface ConditionalValue {
  mean: number;
  variance: number;
}

export interface BoxMeta {
  name: string;
  shortName: string;
  rarity: Rarity;
  source: string;
  rates: Record<string, number>;
  possibleDrops: string[];
  conditionalValue: Record<string, ConditionalValue>;
  conditionalValueSamples?: number;
  evidence?: string;
}

export const SCRAP_VALUE: Record<string, number> = Object.fromEntries(
  Object.entries(raw.scrapValue as Record<string, unknown>).filter(
    (entry): entry is [string, number] => typeof entry[1] === "number",
  ),
);

export const RESOURCE_BOX = "woodenCase";
export const RESOURCE_TYPES = ["raw", "product"];
export const TOOL_BOX = "toolbox";

/** Official Production skill roll bounds [min, max] per rarity tier for Toolbox drops */
export const TOOL_PRODUCTION_RANGES: Record<Rarity, [number, number]> = {
  common: [3, 6],
  uncommon: [7, 12],
  rare: [13, 20],
  epic: [21, 30],
  legendary: [31, 45],
  mythic: [46, 65],
};

export const TOOL_FAMILIES = [
  "sickle",
  "pickaxe",
  "skillet",
  "hammer",
  "flask",
  "caliper",
] as const;

export const BOXES: Record<string, BoxMeta> = Object.fromEntries(
  Object.entries(raw.boxes as Record<string, Omit<BoxMeta, "conditionalValue"> & {
    conditionalValue?: Record<string, ConditionalValue>;
  }>).map(([code, box]) => [
    code,
    {
      ...box,
      conditionalValue: Object.fromEntries(
        Object.keys(box.rates)
          .filter((rarity) => (box.rates[rarity] ?? 0) > 0)
          .map((rarity) => [
            rarity,
            box.conditionalValue?.[rarity] ?? {
              mean: SCRAP_VALUE[rarity] ?? 0,
              variance: 0,
            },
          ]),
      ),
    },
  ]),
);

/**
 * Mean and variance of one opening's value, in scrap-equivalents,
 * computed via the Law of Total Variance:
 *   E[X]   = SUM(p_r * mu_r)
 *   Var[X] = SUM(p_r * (var_r + mu_r^2)) - E[X]^2
 */
export function unitMoments(box: string): { mean: number; variance: number } {
  const meta = BOXES[box];
  if (!meta) return { mean: 0, variance: 0 };
  let mean = 0;
  let second = 0;
  for (const [rarity, p] of Object.entries(meta.rates)) {
    if (p <= 0) continue;
    const stats = meta.conditionalValue[rarity] ?? { mean: 0, variance: 0 };
    mean += p * stats.mean;
    second += p * (stats.variance + stats.mean * stats.mean);
  }
  return { mean, variance: Math.max(0, second - mean * mean) };
}

export const MIN_RELIABLE_SAMPLE = 300;
export const SAMPLE_WARN = 50;

export const RARITY_COLORS: Record<string, string> = {
  common: "#94a3b8",      // Slate silver
  uncommon: "#10b981",    // Emerald green
  rare: "#3b82f6",        // Radiant sapphire
  epic: "#a855f7",        // Mystic violet
  legendary: "#f59e0b",   // Golden sun
  mythic: "#ef4444",      // Crimson flame
};

export const RARITY_BG_GLOW: Record<string, string> = {
  common: "rgba(148, 163, 184, 0.15)",
  uncommon: "rgba(16, 185, 129, 0.2)",
  rare: "rgba(59, 130, 246, 0.25)",
  epic: "rgba(168, 85, 247, 0.25)",
  legendary: "rgba(245, 158, 11, 0.3)",
  mythic: "rgba(239, 68, 68, 0.35)",
};

export const RARITY_LABEL: Record<string, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
  legendary: "Legendary",
  mythic: "Mythic",
};

/** Mapping of item codes to their asset figure inside /figures/ */
export const KNOWN_ITEM_FIGURES: Record<string, string> = {
  case1: "/figures/case1_green_case.png",
  case2: "/figures/case2_elite.png",
  toolbox: "/figures/toolbox.webp",
  ammo: "/figures/ammo.png",
  lightAmmo: "/figures/lightAmmo.png",
  heavyAmmo: "/figures/heavyAmmo.png",
  bread: "/figures/bread.png",
  concrete: "/figures/concrete.png",
  cookedFish: "/figures/cookedFish.png",
  fish: "/figures/fish.png",
  grain: "/figures/grain.png",
  iron: "/figures/iron.png",
  lead: "/figures/lead.png",
  limestone: "/figures/limestone.png",
  livestock: "/figures/livestock.png",
  oil: "/figures/oil.png",
  paper: "/figures/paper.png",
  petroleum: "/figures/petroleum.png",
  pill: "/figures/pill.png",
  cocaine: "/figures/pill.png",
  cocain: "/figures/pill.png",
  plant: "/figures/plant.png",
  coca: "/figures/plant.png",
  scraps: "/figures/scraps.png",
  steak: "/figures/steak.png",
  steel: "/figures/steel.png",
  wood: "/figures/wood.png",
  sickle: "/figures/sickle.webp",
  pickaxe: "/figures/pickaxe.webp",
  skillet: "/figures/skillet.webp",
  hammer: "/figures/hammer.webp",
  flask: "/figures/flask.webp",
  caliper: "/figures/caliper.webp",
};

/**
 * Maps raw API item codes to clean, friendly display names.
 * Translates sensitive or internal game codes (e.g. coca -> Mysterious Plant, cocaine -> Pill).
 */
export function formatItemName(code: string | null | undefined): string {
  if (!code) return "";
  const lower = code.toLowerCase();
  if (lower === "coca" || lower === "plant") return "Mysterious Plant";
  if (lower === "cocaine" || lower === "cocain" || lower === "pill") return "Pill";
  if (lower === "toolbox") return "Toolbox";
  return code;
}

/** Get the image URL for an item code, or return null if not directly known */
export function getItemFigure(code: string): string | null {
  if (!code) return null;
  if (KNOWN_ITEM_FIGURES[code]) return KNOWN_ITEM_FIGURES[code];
  const lower = code.toLowerCase();
  if (lower.includes("case1")) return "/figures/case1_green_case.png";
  if (lower.includes("case2")) return "/figures/case2_elite.png";
  if (lower.includes("toolbox")) return "/figures/toolbox.webp";
  for (const fam of TOOL_FAMILIES) {
    if (lower.startsWith(fam)) {
      return `/figures/${fam}.webp`;
    }
  }
  return null;
}
