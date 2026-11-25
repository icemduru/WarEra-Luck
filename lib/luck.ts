/**
 * Enhanced Scoring & History Analytics Engine for WarEra Luck.
 *
 * Provides:
 *   1. Luck score & percentile via Z-score and normal CDF.
 *   2. Box-by-box breakdown with chi-square goodness of fit.
 *   3. Cumulative luck trajectory for interactive timeline charts.
 *   4. Dry spells, pity streaks, and drought analysis.
 *   5. Granular item rolls, skills, and item collection matrix.
 */

import {
  BOXES,
  MIN_RELIABLE_SAMPLE,
  RESOURCE_BOX,
  RESOURCE_TYPES,
  SCRAP_VALUE,
  SAMPLE_WARN,
  TOOL_BOX,
  TOOL_PRODUCTION_RANGES,
  unitMoments,
} from "./baseline";
import { chi2Sf, normalCdf, normalInv, type Rarity, RARITY_ORDER } from "./stats";
import type { BoxMarketInfo, GameConfig, ItemSkills, OpenCaseTx, UserProfile } from "./warera";

export const GEAR_TIERS: Record<Rarity, string[]> = {
  common: ["helmet1", "chest1", "pants1", "boots1", "gloves1", "knife"],
  uncommon: ["helmet2", "chest2", "pants2", "boots2", "gloves2", "gun"],
  rare: ["helmet3", "chest3", "pants3", "boots3", "gloves3", "rifle"],
  epic: ["helmet4", "chest4", "pants4", "boots4", "gloves4", "sniper"],
  legendary: ["helmet5", "chest5", "pants5", "boots5", "gloves5", "tank"],
  mythic: ["helmet6", "chest6", "pants6", "boots6", "gloves6", "jet"],
};

export interface BoxSimulation {
  simulationsCount: number;
  expectedGold: number;
  medianGold: number;
  p10Gold: number;
  p90Gold: number;
  simulatedPercentile: number;
}

export interface ValueModel {
  scrapPrice: number;
  unitPrices: Record<string, number>;
  gearPrices?: Record<string, number>;
  boxPrices?: Record<string, BoxMarketInfo>;
}

export interface DetailedOpening {
  id: string;
  box: string;
  boxIsExact: boolean;
  itemCode: string;
  quantity: number;
  rarity: Rarity;
  itemType: string | null;
  skills?: ItemSkills;
  state?: number;
  maxState?: number;
  openedAt: string;
  scrapValue: number;
  goldValue: number;
  expectedScraps: number;
  expectedGold: number;
  productionValue?: number;
  expectedProduction?: number;
  isRarePlus: boolean;
}

export interface TrajectoryPoint {
  index: number;
  time: string;
  cumActual: number;
  cumExpected: number;
  delta: number;
  itemCode: string;
  rarity: Rarity;
  isRarePlus: boolean;
}

export interface StreaksAnalysis {
  totalRarePlus: number;
  expectedRarePlus: number;
  currentDrySpell: number; // boxes since last Rare+
  maxDrySpell: number;     // longest drought without Rare+
  avgBoxesPerRarePlus: number;
  expectedAvgBoxesPerRarePlus: number;
  bestLuckyRun: {
    rareCount: number;
    windowSize: number;
  };
}

export interface ItemSummary {
  code: string;
  count: number;
  totalQuantity: number;
  rarity: Rarity;
  itemType: string | null;
  totalScrapValue: number;
  totalGoldValue: number;
  topSkills?: ItemSkills;
}

export interface BoxResult {
  box: string;
  name: string;
  opens: number;
  exactBoxCount: number;
  observed: Record<string, number>;
  expected: Record<string, number>;
  actualValue: number;
  expectedValue: number;
  actualGoldValue: number;
  expectedGoldValue: number;
  boxMarketUnitPrice?: number;
  boxTotalMarketCost?: number;
  boxMarketBid?: number;
  boxMarketAsk?: number;
  isResourceBox: boolean;
  zScore: number | null;
  percentile: number | null;
  luckScore: number | null;
  verdict: string;
  reliability: "low" | "medium" | "high";
  chiSquare: number | null;
  chiSquareDf: number | null;
  chiSquareP: number | null;
  oddsVerdict: string;
  rarePlusActual: number;
  rarePlusExpected: number;
  bestDrop: DetailedOpening | null;
  worstDrop: DetailedOpening | null;
  anomalies: string[];
  needsMore: number;
  simulation?: BoxSimulation | null;
}

export interface ToolboxSimulation {
  simulationsCount: number;
  expectedProduction: number;
  medianProduction: number;
  p10Production: number;
  p90Production: number;
  simulatedPercentile: number;
}

export interface ToolboxResult {
  box: "toolbox";
  name: string;
  opens: number;
  observed: Record<string, number>;
  expected: Record<string, number>;
  actualProduction: number;
  expectedProduction: number;
  avgProductionPerBox: number;
  expectedAvgProductionPerBox: number;
  zScore: number | null;
  percentile: number | null;
  luckScore: number | null;
  verdict: string;
  verdictHeadline: string;
  reliability: "low" | "medium" | "high";
  rarePlusActual: number;
  rarePlusExpected: number;
  bestDrop: DetailedOpening | null;
  worstDrop: DetailedOpening | null;
  simulation: ToolboxSimulation | null;
}

export interface FullLuckReport {
  playerId: string;
  profile: UserProfile | null;
  totalOpens: number;
  totalValue: number;
  totalExpectedValue: number;
  totalGoldValue: number;
  totalExpectedGoldValue: number;
  totalBoxesMarketCost?: number;
  zScore: number | null;
  percentile: number | null;
  luckScore: number | null;
  verdict: string;
  verdictHeadline: string;
  reliability: "low" | "medium" | "high";
  summary: string;
  boxes: BoxResult[];
  toolboxReport: ToolboxResult | null;
  streaks: StreaksAnalysis;
  trajectory: TrajectoryPoint[];
  itemSummaries: ItemSummary[];
  history: DetailedOpening[];
}

/* --------------------------------------------------------- classification */

export function calculateOpeningValue(
  itemCode: string,
  quantity: number,
  rarity: Rarity,
  itemType: string | null,
  values?: ValueModel,
): { scrapVal: number; goldVal: number } {
  const scrapPrice = values?.scrapPrice ?? 0.2429;

  // 1. Resources from Wooden Case (raw materials, food, ammo)
  if (values && itemType && RESOURCE_TYPES.includes(itemType)) {
    const unitGold = values.unitPrices[itemCode] ?? 0;
    const totalGold = unitGold * quantity;
    const scrapVal = scrapPrice > 0 ? totalGold / scrapPrice : quantity * (SCRAP_VALUE[rarity] ?? 6);
    return { scrapVal, goldVal: totalGold };
  }

  // 2. Equipment / Weapon -> Real market price if available, else dismantle scrap floor
  const scrapYield = SCRAP_VALUE[rarity] ?? 6;
  const scrapFloorGold = scrapYield * scrapPrice;
  const marketGold = values?.gearPrices?.[itemCode];
  const goldVal = marketGold && marketGold > 0 ? marketGold * quantity : scrapFloorGold * quantity;
  const scrapVal = scrapPrice > 0 ? goldVal / scrapPrice : scrapYield * quantity;
  return { scrapVal, goldVal };
}

export function classifyTransaction(
  tx: OpenCaseTx,
  config: GameConfig,
  values?: ValueModel,
): DetailedOpening | null {
  const nested = tx.item ?? null;
  const dropCode = nested?.code || tx.itemCode;
  if (!dropCode) return null;

  const meta = config.items[dropCode];
  if (!meta || !meta.rarity) return null;

  const rarity = meta.rarity as Rarity;
  const quantity = tx.quantity ?? 1;
  const itemType = meta.type ?? nested?.type ?? null;

  // Option A: Retire discontinued Wooden Cases (resource crates) completely
  if (
    !nested?.code ||
    tx.itemCode === RESOURCE_BOX ||
    (itemType !== null && RESOURCE_TYPES.includes(itemType))
  ) {
    return null;
  }

  const isRarePlus = ["epic", "legendary", "mythic"].includes(rarity);

  // Handle Toolbox drops (non-tradable tools scored by Production stat roll)
  if (tx.itemCode === TOOL_BOX || itemType === "tool") {
    const range = TOOL_PRODUCTION_RANGES[rarity] ?? [3, 6];
    const midpoint = (range[0] + range[1]) / 2;
    const rawProd = nested?.skills?.production;
    const productionValue =
      typeof rawProd === "number" && Number.isFinite(rawProd) ? rawProd : midpoint;
    const expectedProduction = unitMoments(TOOL_BOX).mean;

    return {
      id: tx._id,
      box: TOOL_BOX,
      boxIsExact: true,
      itemCode: dropCode,
      quantity,
      rarity,
      itemType: itemType ?? "tool",
      skills: nested?.skills,
      state: nested?.state,
      maxState: nested?.maxState,
      openedAt: tx.createdAt,
      scrapValue: 0,
      goldValue: 0,
      expectedScraps: 0,
      expectedGold: 0,
      productionValue,
      expectedProduction,
      isRarePlus,
    };
  }

  const box = tx.itemCode;
  const boxIsExact = Boolean(BOXES[box]);

  const { scrapVal, goldVal } = calculateOpeningValue(
    dropCode,
    quantity,
    rarity,
    itemType,
    values,
  );

  const moments = unitMoments(box);
  const expectedScraps = moments.mean;
  const expectedGold = getBoxExpectedGoldUnit(box, values);

  return {
    id: tx._id,
    box,
    boxIsExact,
    itemCode: dropCode,
    quantity,
    rarity,
    itemType,
    skills: nested?.skills,
    state: nested?.state,
    maxState: nested?.maxState,
    openedAt: tx.createdAt,
    scrapValue: scrapVal,
    goldValue: goldVal,
    expectedScraps,
    expectedGold,
    isRarePlus,
  };
}

/* ------------------------------------------------------------- verdicts */

export function verdictFor(percentile: number | null): { verdict: string; headline: string } {
  if (percentile === null) {
    return { verdict: "Unknown", headline: "Not enough data" };
  }
  if (percentile >= 0.99) {
    return { verdict: "Legendary Luck", headline: "Blessed by the WarEra Gods" };
  }
  if (percentile >= 0.95) {
    return { verdict: "Extremely Lucky", headline: "Raking in insane drop value" };
  }
  if (percentile >= 0.80) {
    return { verdict: "Very Lucky", headline: "Beating the house with ease" };
  }
  if (percentile >= 0.60) {
    return { verdict: "Slightly Lucky", headline: "Ahead of the statistical average" };
  }
  if (percentile >= 0.40) {
    return { verdict: "About Average", headline: "Fair and square with the odds" };
  }
  if (percentile >= 0.20) {
    return { verdict: "Slightly Unlucky", headline: "Running slightly below curve" };
  }
  if (percentile >= 0.05) {
    return { verdict: "Unlucky", headline: "The cases took a heavy toll" };
  }
  if (percentile >= 0.01) {
    return { verdict: "Very Unlucky", headline: "A painful RNG cold streak" };
  }
  return { verdict: "Cursed Luck", headline: "The absolute worst luck imaginable" };
}

function reliabilityFor(opens: number): "low" | "medium" | "high" {
  if (opens >= MIN_RELIABLE_SAMPLE) return "high";
  if (opens >= SAMPLE_WARN) return "medium";
  return "low";
}

function oddsVerdictFor(p: number | null, opens: number): string {
  if (p === null || opens === 0) return "Sample too small to test";
  if (p >= 0.05) return "Matches published odds perfectly";
  if (p >= 0.01) return "Minor statistical variance from published odds";
  return "Significant deviation from published odds";
}

/* ------------------------------------------------------------ chi-square */

function goodnessOfFit(
  counts: Record<string, number>,
  rates: Record<string, number>,
  n: number,
): { stat: number | null; df: number | null; p: number | null } {
  if (n <= 0) return { stat: null, df: null, p: null };

  const thick: Array<[number, number]> = [];
  let thinExpected = 0;

  for (const [rarity, rate] of Object.entries(rates)) {
    if (rate <= 0) continue;
    const expected = n * rate;
    if (expected < 5) thinExpected += expected;
    else thick.push([counts[rarity] ?? 0, expected]);
  }

  if (thinExpected > 0) {
    const observedTotal = Object.values(counts).reduce((a, b) => a + b, 0);
    const thickObserved = thick.reduce((a, [o]) => a + o, 0);
    thick.push([observedTotal - thickObserved, thinExpected]);
  }

  const usable = thick.filter(([, e]) => e > 0);
  if (usable.length < 2) return { stat: null, df: null, p: null };

  const stat = usable.reduce((sum, [o, e]) => sum + ((o - e) ** 2) / e, 0);
  const df = usable.length - 1;
  return { stat, df, p: chi2Sf(stat, df) };
}

export function getBoxExpectedGoldUnit(boxKey: string, values?: ValueModel): number {
  const meta = BOXES[boxKey];
  if (!meta) return 0;
  const isResource = boxKey === RESOURCE_BOX || boxKey === "woodenCase" || meta.possibleDrops.includes("raw");
  const scrapPrice = values?.scrapPrice ?? 0.2439;

  if (isResource) {
    const { mean: meanUnit } = unitMoments(boxKey);
    return meanUnit * scrapPrice;
  }

  const tierValues = getTierMarketValues(values);
  return Object.entries(meta.rates).reduce((sum, [r, p]) => {
    const tierVal = tierValues[r as Rarity] ?? (SCRAP_VALUE[r] ?? 6) * scrapPrice;
    return sum + p * tierVal;
  }, 0);
}

/**
 * Computes average market price in Gold for each rarity tier across all tradeable gear.
 * Falls back to scrap dismantling salvage floor if an item has zero recorded sales.
 */
export function getTierMarketValues(values?: ValueModel): Record<Rarity, number> {
  const scrapPrice = values?.scrapPrice ?? 0.2439;
  const gearPrices = values?.gearPrices ?? {};

  const result: Record<string, number> = {};
  for (const [rarity, codes] of Object.entries(GEAR_TIERS)) {
    const scrapFloor = (SCRAP_VALUE[rarity] ?? 6) * scrapPrice;
    let sum = 0;
    for (const code of codes) {
      const price = gearPrices[code];
      sum += typeof price === "number" && price > 0 ? price : scrapFloor;
    }
    result[rarity] = codes.length > 0 ? sum / codes.length : scrapFloor;
  }
  return result as Record<Rarity, number>;
}

/**
 * Runs an accurate Monte Carlo simulation (5,000 independent players opening N cases)
 * with the exact published drop odds and granular item rolls.
 */
export function runBoxSimulation(
  boxKey: string,
  opens: number,
  actualGold: number,
  tierValues: Record<Rarity, number>,
  values?: ValueModel,
  simulationsCount = 5000,
): BoxSimulation | null {
  if (opens <= 0) return null;
  const meta = BOXES[boxKey];
  if (!meta) return null;

  const isResource = boxKey === RESOURCE_BOX || boxKey === "woodenCase" || meta.possibleDrops.includes("raw");
  const scrapPrice = values?.scrapPrice ?? 0.2439;
  const gearPrices = values?.gearPrices ?? {};

  // Build exact item price pools per tier (5 armor + 1 weapon per tier)
  const tierItemPrices: Record<string, number[]> = {};
  for (const [rarity, codes] of Object.entries(GEAR_TIERS)) {
    const scrapFloor = (SCRAP_VALUE[rarity] ?? 6) * scrapPrice;
    tierItemPrices[rarity] = codes.map((c) => {
      const p = gearPrices[c];
      return typeof p === "number" && p > 0 ? p : scrapFloor;
    });
  }

  // Build CDF table
  const entries: Array<{ tier: string; p: number; isResource: boolean; resVal?: number }> = [];
  for (const [tier, p] of Object.entries(meta.rates)) {
    if (p <= 0) continue;
    if (isResource) {
      const cond = meta.conditionalValue[tier]?.mean ?? (SCRAP_VALUE[tier] ?? 6);
      entries.push({ tier, p, isResource: true, resVal: cond * scrapPrice });
    } else {
      entries.push({ tier, p, isResource: false });
    }
  }

  if (entries.length === 0) return null;

  const cdf: Array<{ threshold: number; tier: string; isResource: boolean; resVal?: number }> = [];
  let cum = 0;
  for (const e of entries) {
    cum += e.p;
    cdf.push({ threshold: cum, tier: e.tier, isResource: e.isResource, resVal: e.resVal });
  }

  const results = new Float64Array(simulationsCount);
  let belowOrEqual = 0;

  // Deterministic seeded PRNG (Mulberry32) ensures consistent simulation results across runs for identical data
  let sState = (opens * 1664525 + boxKey.split("").reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 1013904223)) >>> 0;
  const nextRand = () => {
    sState = (sState + 0x6d2b79f5) | 0;
    let t = Math.imul(sState ^ (sState >>> 15), 1 | sState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  for (let s = 0; s < simulationsCount; s++) {
    let sum = 0;
    for (let i = 0; i < opens; i++) {
      const rand = nextRand();
      for (let c = 0; c < cdf.length; c++) {
        if (rand <= cdf[c].threshold || c === cdf.length - 1) {
          const entry = cdf[c];
          if (entry.isResource) {
            sum += entry.resVal ?? 0;
          } else {
            const items = tierItemPrices[entry.tier] || [tierValues[entry.tier as Rarity] ?? 1.5];
            const chosen = items[Math.floor(nextRand() * items.length)];
            sum += chosen;
          }
          break;
        }
      }
    }
    results[s] = sum;
    if (sum <= actualGold) {
      belowOrEqual++;
    }
  }

  results.sort();
  const medianGold = results[Math.floor(simulationsCount * 0.5)];
  const p10Gold = results[Math.floor(simulationsCount * 0.1)];
  const p90Gold = results[Math.floor(simulationsCount * 0.9)];
  const meanGold = results.reduce((a, b) => a + b, 0) / simulationsCount;
  const simulatedPercentile = Math.round((belowOrEqual / simulationsCount) * 1000) / 10;

  return {
    simulationsCount,
    expectedGold: Number(meanGold.toFixed(1)),
    medianGold: Number(medianGold.toFixed(1)),
    p10Gold: Number(p10Gold.toFixed(1)),
    p90Gold: Number(p90Gold.toFixed(1)),
    simulatedPercentile,
  };
}

/**
 * Runs a unified Portfolio Monte Carlo simulation across the player's ENTIRE mix of opened cases.
 * Simulates independent players opening the exact combination of cases (e.g. 600 Green + 20 Elite + 30 Wooden)
 * to evaluate the true empirical percentile rank of their total market Gold outcome.
 */
export function runPortfolioSimulation(
  boxCounts: Record<string, number>,
  actualTotalGold: number,
  tierValues: Record<Rarity, number>,
  values?: ValueModel,
  simulationsCount = 4000,
): { simulatedPercentile: number; zScore: number } | null {
  const activeBoxes = Object.entries(boxCounts).filter(([, count]) => count > 0);
  if (activeBoxes.length === 0) return null;

  const scrapPrice = values?.scrapPrice ?? 0.2439;
  const gearPrices = values?.gearPrices ?? {};

  // Build exact item price pools per tier (5 armor + 1 weapon per tier)
  const tierItemPrices: Record<string, number[]> = {};
  for (const [rarity, codes] of Object.entries(GEAR_TIERS)) {
    const scrapFloor = (SCRAP_VALUE[rarity] ?? 6) * scrapPrice;
    tierItemPrices[rarity] = codes.map((c) => {
      const p = gearPrices[c];
      return typeof p === "number" && p > 0 ? p : scrapFloor;
    });
  }

  // Prebuild CDF tables per box type
  const boxCdfs: Array<{
    count: number;
    cdf: Array<{ threshold: number; tier: string; isResource: boolean; resVal?: number }>;
  }> = [];

  let totalOpens = 0;
  for (const [boxKey, count] of activeBoxes) {
    const meta = BOXES[boxKey];
    if (!meta) continue;
    const isResource = boxKey === RESOURCE_BOX || boxKey === "woodenCase" || meta.possibleDrops.includes("raw");
    const entries: Array<{ tier: string; p: number; isResource: boolean; resVal?: number }> = [];
    for (const [tier, p] of Object.entries(meta.rates)) {
      if (p <= 0) continue;
      if (isResource) {
        const cond = meta.conditionalValue[tier]?.mean ?? (SCRAP_VALUE[tier] ?? 6);
        entries.push({ tier, p, isResource: true, resVal: cond * scrapPrice });
      } else {
        entries.push({ tier, p, isResource: false });
      }
    }
    if (entries.length === 0) continue;

    let cum = 0;
    const cdf: Array<{ threshold: number; tier: string; isResource: boolean; resVal?: number }> = [];
    for (const e of entries) {
      cum += e.p;
      cdf.push({ threshold: cum, tier: e.tier, isResource: e.isResource, resVal: e.resVal });
    }
    boxCdfs.push({ count, cdf });
    totalOpens += count;
  }

  if (boxCdfs.length === 0 || totalOpens === 0) return null;

  // Mulberry32 deterministic seeded PRNG
  let sState = ((totalOpens * 1664525) ^ Math.floor(actualTotalGold * 100)) >>> 0;
  const nextRand = () => {
    sState = (sState + 0x6d2b79f5) | 0;
    let t = Math.imul(sState ^ (sState >>> 15), 1 | sState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  let belowOrEqual = 0;
  for (let s = 0; s < simulationsCount; s++) {
    let simTotal = 0;
    for (let b = 0; b < boxCdfs.length; b++) {
      const { count, cdf } = boxCdfs[b];
      for (let i = 0; i < count; i++) {
        const rand = nextRand();
        for (let c = 0; c < cdf.length; c++) {
          if (rand <= cdf[c].threshold || c === cdf.length - 1) {
            const entry = cdf[c];
            if (entry.isResource) {
              simTotal += entry.resVal ?? 0;
            } else {
              const items = tierItemPrices[entry.tier] || [tierValues[entry.tier as Rarity] ?? 1.5];
              simTotal += items[Math.floor(nextRand() * items.length)];
            }
            break;
          }
        }
      }
    }
    if (simTotal <= actualTotalGold) {
      belowOrEqual++;
    }
  }

  const simulatedPercentile = Math.max(0.0005, Math.min(0.9995, belowOrEqual / simulationsCount));
  const zScore = normalInv(simulatedPercentile);

  return {
    simulatedPercentile,
    zScore,
  };
}

/* ------------------------------------------------------------ box scorer */

function scoreBox(
  boxKey: string,
  openings: DetailedOpening[],
  values?: ValueModel,
): BoxResult {
  const meta = BOXES[boxKey] ?? {
    name: boxKey,
    shortName: boxKey,
    rarity: "common" as Rarity,
    source: "unknown",
    rates: { common: 1.0 },
    possibleDrops: [],
    conditionalValue: {},
  };

  const rates = meta.rates;
  const n = openings.length;

  const counts: Record<string, number> = {};
  for (const o of openings) {
    counts[o.rarity] = (counts[o.rarity] ?? 0) + 1;
  }

  const expected: Record<string, number> = {};
  for (const [rarity, rate] of Object.entries(rates)) {
    if (rate > 0) expected[rarity] = n * rate;
  }

  const actualValue = openings.reduce((sum, o) => sum + o.scrapValue, 0);
  const actualGoldValue = openings.reduce((sum, o) => sum + o.goldValue, 0);
  const { mean: meanUnit, variance: varUnit } = unitMoments(boxKey);
  const expectedValue = n * meanUnit;
  const scrapPrice = values?.scrapPrice ?? 0.2434;
  const isResourceBox = boxKey === RESOURCE_BOX || boxKey === "woodenCase";

  // True Market Value Model: calculates expected Gold yield using live tier market prices
  const tierValues = getTierMarketValues(values);
  let expectedGoldUnit = 0;
  if (isResourceBox) {
    expectedGoldUnit = meanUnit * scrapPrice;
  } else {
    expectedGoldUnit = Object.entries(rates).reduce((sum, [r, p]) => {
      const tierVal = tierValues[r as Rarity] ?? (SCRAP_VALUE[r] ?? 6) * scrapPrice;
      return sum + p * tierVal;
    }, 0);
  }
  const expectedGoldValue = n * expectedGoldUnit;

  // Run fast 5,000-iteration Monte Carlo simulation in background
  const simulation = runBoxSimulation(boxKey, n, actualGoldValue, tierValues, values, 5000);

  let zScore: number | null = null;
  let percentile: number | null = null;
  if (simulation && n >= 3) {
    percentile = simulation.simulatedPercentile / 100;
    zScore = normalInv(Math.max(0.0005, Math.min(0.9995, percentile)));
  } else {
    const sd = Math.sqrt(n * varUnit);
    if (n > 0 && sd > 0) {
      zScore = (actualValue - expectedValue) / sd;
      percentile = normalCdf(zScore);
    }
  }

  const gof = goodnessOfFit(counts, rates, n);
  const sorted = [...openings].sort(
    (a, b) => b.goldValue - a.goldValue || b.scrapValue - a.scrapValue,
  );
  // High-tier jackpot drops: strictly Epic, Legendary, and Mythic
  const highTiers = new Set(["epic", "legendary", "mythic"]);
  const rarePlusActual = openings.filter((o) => highTiers.has(o.rarity)).length;
  const rarePlusExpected =
    n * Object.entries(rates).reduce((s, [r, p]) => (highTiers.has(r) ? s + p : s), 0);

  const exactBoxCount = openings.filter((o) => o.boxIsExact).length;

  const anomalies: string[] = [];
  for (const o of openings) {
    if ((rates[o.rarity] ?? 0) === 0) {
      anomalies.push(`${o.itemCode} (${o.rarity}) has 0% published rate in ${meta.name}`);
    }
  }

  const { verdict } = verdictFor(percentile);

  const boxInfo = values?.boxPrices?.[boxKey];
  const boxMarketUnitPrice = boxInfo?.unitPrice ?? 0;
  const boxTotalMarketCost = boxMarketUnitPrice > 0 ? boxMarketUnitPrice * n : undefined;

  return {
    box: boxKey,
    name: meta.name,
    opens: n,
    exactBoxCount,
    observed: counts,
    expected,
    actualValue,
    expectedValue,
    actualGoldValue,
    expectedGoldValue,
    boxMarketUnitPrice: boxMarketUnitPrice > 0 ? boxMarketUnitPrice : undefined,
    boxTotalMarketCost,
    boxMarketBid: boxInfo?.bestBid,
    boxMarketAsk: boxInfo?.bestAsk,
    isResourceBox,
    zScore,
    percentile,
    luckScore: percentile === null ? null : percentile * 100,
    verdict,
    reliability: reliabilityFor(n),
    chiSquare: gof.stat,
    chiSquareDf: gof.df,
    chiSquareP: gof.p,
    oddsVerdict: oddsVerdictFor(gof.p, n),
    rarePlusActual,
    rarePlusExpected,
    bestDrop: sorted[0] ?? null,
    worstDrop: sorted[sorted.length - 1] ?? null,
    anomalies,
    needsMore: Math.max(0, MIN_RELIABLE_SAMPLE - n),
    simulation: simulation ?? null,
  };
}

/* ------------------------------------------------------------ toolbox scorer */

/**
 * Runs a 5,000-trial Monte Carlo simulation for Toolbox openings using official
 * tier odds and uniform integer Production skill rolls within each tier's bounds.
 */
export function runToolboxSimulation(
  opens: number,
  actualProduction: number,
  simulationsCount = 5000,
): ToolboxSimulation | null {
  if (opens <= 0) return null;
  const meta = BOXES[TOOL_BOX];
  if (!meta) return null;

  const cdf: Array<{ threshold: number; min: number; max: number }> = [];
  let cum = 0;
  for (const [tier, p] of Object.entries(meta.rates)) {
    if (p <= 0) continue;
    cum += p;
    const range = TOOL_PRODUCTION_RANGES[tier as Rarity] ?? [3, 6];
    cdf.push({ threshold: cum, min: range[0], max: range[1] });
  }
  if (cdf.length === 0) return null;

  let sState = (opens * 1664525 + 987654321) >>> 0;
  const nextRand = () => {
    sState = (sState + 0x6d2b79f5) | 0;
    let t = Math.imul(sState ^ (sState >>> 15), 1 | sState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const results = new Float64Array(simulationsCount);
  let belowOrEqual = 0;

  for (let s = 0; s < simulationsCount; s++) {
    let sum = 0;
    for (let i = 0; i < opens; i++) {
      const rand = nextRand();
      for (let c = 0; c < cdf.length; c++) {
        if (rand <= cdf[c].threshold || c === cdf.length - 1) {
          const { min, max } = cdf[c];
          sum += min + Math.floor(nextRand() * (max - min + 1));
          break;
        }
      }
    }
    results[s] = sum;
    if (sum <= actualProduction) {
      belowOrEqual++;
    }
  }

  results.sort();
  const medianProduction = results[Math.floor(simulationsCount * 0.5)];
  const p10Production = results[Math.floor(simulationsCount * 0.1)];
  const p90Production = results[Math.floor(simulationsCount * 0.9)];
  const meanProduction = results.reduce((a, b) => a + b, 0) / simulationsCount;
  const simulatedPercentile = Math.round((belowOrEqual / simulationsCount) * 1000) / 10;

  return {
    simulationsCount,
    expectedProduction: Number(meanProduction.toFixed(1)),
    medianProduction: Number(medianProduction.toFixed(1)),
    p10Production: Number(p10Production.toFixed(1)),
    p90Production: Number(p90Production.toFixed(1)),
    simulatedPercentile,
  };
}

function scoreToolbox(openings: DetailedOpening[]): ToolboxResult {
  const meta = BOXES[TOOL_BOX];
  const rates = meta?.rates ?? {
    common: 0.35,
    uncommon: 0.37,
    rare: 0.2,
    epic: 0.065,
    legendary: 0.013,
    mythic: 0.002,
  };
  const n = openings.length;

  const counts: Record<string, number> = {};
  for (const o of openings) {
    counts[o.rarity] = (counts[o.rarity] ?? 0) + 1;
  }

  const expected: Record<string, number> = {};
  for (const [rarity, rate] of Object.entries(rates)) {
    if (rate > 0) expected[rarity] = n * rate;
  }

  const actualProduction = openings.reduce((sum, o) => sum + (o.productionValue ?? 0), 0);
  const { mean: meanUnit, variance: varUnit } = unitMoments(TOOL_BOX);
  const expectedProduction = n * meanUnit;

  const simulation = runToolboxSimulation(n, actualProduction, 5000);

  let zScore: number | null = null;
  let percentile: number | null = null;
  if (simulation && n >= 3) {
    percentile = Math.max(0.0005, Math.min(0.9995, simulation.simulatedPercentile / 100));
    zScore = normalInv(percentile);
  } else {
    const sd = Math.sqrt(n * varUnit);
    if (n > 0 && sd > 0) {
      zScore = (actualProduction - expectedProduction) / sd;
      percentile = Math.max(0.0005, Math.min(0.9995, normalCdf(zScore)));
    }
  }

  const highTiers = new Set(["epic", "legendary", "mythic"]);
  const rarePlusActual = openings.filter((o) => highTiers.has(o.rarity)).length;
  const rarePlusExpected =
    n * Object.entries(rates).reduce((s, [r, p]) => (highTiers.has(r) ? s + p : s), 0);

  const rarityRank = (r: Rarity) => RARITY_ORDER.indexOf(r);
  const sorted = [...openings].sort(
    (a, b) =>
      (b.productionValue ?? 0) - (a.productionValue ?? 0) ||
      rarityRank(b.rarity) - rarityRank(a.rarity),
  );

  const { verdict, headline } = verdictFor(percentile);

  return {
    box: "toolbox",
    name: "Toolbox",
    opens: n,
    observed: counts,
    expected,
    actualProduction,
    expectedProduction,
    avgProductionPerBox: n > 0 ? actualProduction / n : 0,
    expectedAvgProductionPerBox: meanUnit,
    zScore,
    percentile,
    luckScore: percentile === null ? null : percentile * 100,
    verdict,
    verdictHeadline: headline,
    reliability: reliabilityFor(n),
    rarePlusActual,
    rarePlusExpected,
    bestDrop: sorted[0] ?? null,
    worstDrop: sorted[sorted.length - 1] ?? null,
    simulation,
  };
}

/* ------------------------------------------------------------ full analytics */

export function analyzePlayerHistory(
  playerId: string,
  openings: DetailedOpening[],
  profile: UserProfile | null,
  values?: ValueModel,
): FullLuckReport {
  // Split Gear Cases (Green + Elite) from Toolbox drops so Main Score stays strictly Green + Elite
  const toolboxOpenings = openings.filter(
    (o) => o.box === TOOL_BOX || o.itemType === "tool",
  );
  const gearOpenings = openings.filter(
    (o) => o.box !== TOOL_BOX && o.itemType !== "tool",
  );

  // Chronological sort: oldest to newest for gear trajectory and streak calculation
  const chronological = [...gearOpenings].sort(
    (a, b) => new Date(a.openedAt).getTime() - new Date(b.openedAt).getTime(),
  );

  const byBox = new Map<string, DetailedOpening[]>();
  for (const o of gearOpenings) {
    const list = byBox.get(o.box) ?? [];
    list.push(o);
    byBox.set(o.box, list);
  }

  const getBoxOrder = (key: string) => {
    if (key === "case1") return 1;
    if (key === "case2") return 2;
    return 3;
  };

  const boxes = [...byBox.entries()]
    .map(([box, items]) => scoreBox(box, items, values))
    .sort((a, b) => getBoxOrder(a.box) - getBoxOrder(b.box) || b.opens - a.opens);

  const totalOpens = gearOpenings.length;
  const totalValue = boxes.reduce((s, b) => s + b.actualValue, 0);
  const totalExpectedValue = boxes.reduce((s, b) => s + b.expectedValue, 0);
  const totalGoldValue = gearOpenings.reduce((s, b) => s + b.goldValue, 0);
  const totalExpectedGoldValue = boxes.reduce((s, b) => s + b.expectedGoldValue, 0);
  const totalBoxesMarketCost = boxes.reduce((s, b) => s + (b.boxTotalMarketCost ?? 0), 0);

  let zScore: number | null = null;
  let percentile: number | null = null;
  if (totalOpens > 0) {
    const boxCounts: Record<string, number> = {};
    for (const b of boxes) {
      boxCounts[b.box] = b.opens;
    }
    const tierValues = getTierMarketValues(values);
    const portSim = runPortfolioSimulation(boxCounts, totalGoldValue, tierValues, values, 4000);
    if (portSim) {
      percentile = portSim.simulatedPercentile;
      zScore = portSim.zScore;
    } else {
      const weightedPerc =
        boxes.reduce((sum, b) => sum + (b.percentile ?? 0.5) * b.opens, 0) / totalOpens;
      percentile = Math.max(0.0005, Math.min(0.9995, weightedPerc));
      zScore = normalInv(percentile);
    }
  }

  const { verdict, headline } = verdictFor(percentile);
  const toolboxReport = toolboxOpenings.length > 0 ? scoreToolbox(toolboxOpenings) : null;

  /* Trajectory - Exclusively in Market Gold */
  let runningActual = 0;
  let runningExpected = 0;
  const step = Math.max(1, Math.floor(chronological.length / 100)); // Sample ~100 points for chart performance
  const trajectory: TrajectoryPoint[] = [];

  chronological.forEach((o, i) => {
    runningActual += o.goldValue;
    runningExpected += o.expectedGold;
    if (i % step === 0 || i === chronological.length - 1) {
      trajectory.push({
        index: i + 1,
        time: o.openedAt,
        cumActual: Number(runningActual.toFixed(1)),
        cumExpected: Number(runningExpected.toFixed(1)),
        delta: Number((runningActual - runningExpected).toFixed(1)),
        itemCode: o.itemCode,
        rarity: o.rarity,
        isRarePlus: o.isRarePlus,
      });
    }
  });

  /* Streaks and Droughts */
  let currentDrought = 0;
  let maxDrought = 0;
  let totalRarePlus = 0;
  const rareIndices: number[] = [];

  chronological.forEach((o, i) => {
    if (o.isRarePlus) {
      totalRarePlus++;
      rareIndices.push(i);
      currentDrought = 0;
    } else {
      currentDrought++;
      if (currentDrought > maxDrought) {
        maxDrought = currentDrought;
      }
    }
  });

  // Calculate best lucky streak (max rare+ in any 10-opening sliding window)
  let bestRareInWindow = 0;
  const windowSize = Math.min(10, Math.max(3, chronological.length));
  for (let i = 0; i <= chronological.length - windowSize; i++) {
    const rareCount = chronological.slice(i, i + windowSize).filter((o) => o.isRarePlus).length;
    if (rareCount > bestRareInWindow) {
      bestRareInWindow = rareCount;
    }
  }

  const expectedRarePlusTotal = boxes.reduce((sum, b) => sum + b.rarePlusExpected, 0);
  const avgBoxesPerRarePlus = totalRarePlus > 0 ? totalOpens / totalRarePlus : totalOpens;
  const expectedAvgBoxesPerRarePlus =
    expectedRarePlusTotal > 0 ? totalOpens / expectedRarePlusTotal : 15;

  const streaks: StreaksAnalysis = {
    totalRarePlus,
    expectedRarePlus: expectedRarePlusTotal,
    currentDrySpell: currentDrought,
    maxDrySpell: maxDrought,
    avgBoxesPerRarePlus: Math.round(avgBoxesPerRarePlus * 10) / 10,
    expectedAvgBoxesPerRarePlus: Math.round(expectedAvgBoxesPerRarePlus * 10) / 10,
    bestLuckyRun: {
      rareCount: bestRareInWindow,
      windowSize,
    },
  };

  /* Item Inventory Matrix (Gear + Tools, keeping highest Production roll per tool code) */
  const itemMap = new Map<string, ItemSummary>();
  for (const o of openings) {
    const existing = itemMap.get(o.itemCode);
    if (existing) {
      existing.count += 1;
      existing.totalQuantity += o.quantity;
      existing.totalScrapValue += o.scrapValue;
      existing.totalGoldValue += o.goldValue;
      if (o.skills && Object.keys(o.skills).length) {
        const merged = { ...(existing.topSkills || {}), ...o.skills };
        if (
          typeof existing.topSkills?.production === "number" &&
          typeof o.skills.production === "number"
        ) {
          merged.production = Math.max(existing.topSkills.production, o.skills.production);
        }
        existing.topSkills = merged;
      }
    } else {
      itemMap.set(o.itemCode, {
        code: o.itemCode,
        count: 1,
        totalQuantity: o.quantity,
        rarity: o.rarity,
        itemType: o.itemType,
        totalScrapValue: o.scrapValue,
        totalGoldValue: o.goldValue,
        topSkills: o.skills,
      });
    }
  }

  const itemSummaries = [...itemMap.values()].sort(
    (a, b) =>
      b.totalGoldValue - a.totalGoldValue ||
      b.totalScrapValue - a.totalScrapValue ||
      (b.topSkills?.production ?? 0) - (a.topSkills?.production ?? 0) ||
      b.count - a.count,
  );

  /* Newest first for default history table view */
  const newestFirstHistory = [...openings].sort(
    (a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime(),
  );

  return {
    playerId,
    profile,
    totalOpens,
    totalValue,
    totalExpectedValue,
    totalGoldValue,
    totalExpectedGoldValue,
    totalBoxesMarketCost,
    zScore,
    percentile,
    luckScore: percentile === null ? null : percentile * 100,
    verdict,
    verdictHeadline: headline,
    reliability: reliabilityFor(totalOpens),
    summary: createSummary(
      boxes,
      totalOpens,
      percentile,
      totalGoldValue - totalExpectedGoldValue,
    ),
    boxes,
    toolboxReport,
    streaks,
    trajectory,
    itemSummaries,
    history: newestFirstHistory,
  };
}

function createSummary(
  boxes: BoxResult[],
  total: number,
  percentile: number | null,
  goldDelta: number,
): string {
  if (!boxes.length || total === 0) return "No case openings recorded for this player.";
  const boxSummary = boxes.map((b) => `${b.name} ×${b.opens.toLocaleString()}`).join(", ");
  const deltaStr =
    goldDelta >= 0
      ? `+${goldDelta.toFixed(1)} Gold above expected market baseline`
      : `${goldDelta.toFixed(1)} Gold below expected market baseline`;

  if (percentile === null) {
    return `${total.toLocaleString()} total openings (${boxSummary}). Insufficient data to determine a statistically sound percentile.`;
  }

  const pct = (percentile * 100).toFixed(1);
  return `${total.toLocaleString()} total openings (${boxSummary}). Placed at the ${pct}th percentile of the theoretical probability distribution (${deltaStr}).`;
}
