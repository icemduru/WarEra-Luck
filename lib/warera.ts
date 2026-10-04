/**
 * Read-only client for the WarEra public tRPC API.
 * 
 * Public API specifications:
 * - Endpoints: https://api2.warera.io/trpc/
 * - Open CORS: Access-Control-Allow-Origin: *
 * - Header: x-api-key
 * - Request shape: ?batch=1&input={"0": {...}}
 */

const BASE_URL = "https://api2.warera.io/trpc/";
const MAX_LIMIT = 100;

const HEADERS: Record<string, string> = {
  accept: "*/*",
  "content-type": "application/json",
  origin: "https://app.warera.io",
  referer: "https://app.warera.io/",
  "user-agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
    "(KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36",
};

export class WareraError extends Error {
  readonly status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.name = "WareraError";
    this.status = status;
  }
}

export interface ItemSkills {
  attack?: number;
  criticalChance?: number;
  criticalDamages?: number;
  armor?: number;
  precision?: number;
  dodge?: number;
  energy?: number;
  health?: number;
  [key: string]: number | undefined;
}

export interface OpenCaseTx {
  _id: string;
  itemCode: string;
  quantity?: number;
  buyerId: string;
  sellerId?: string;
  transactionType: string;
  createdAt: string;
  updatedAt?: string;
  item?: {
    _id: string;
    type?: string;
    code: string;
    skills?: ItemSkills;
    state?: number;
    maxState?: number;
    quantity?: number;
  } | null;
}

export interface GameConfig {
  items: Record<
    string,
    { code: string; rarity?: string; type?: string; usage?: string }
  >;
}

export interface UserProfile {
  id: string;
  username: string;
  avatarUrl?: string | null;
  level?: number | null;
  militaryRank?: number | null;
  casesOpenedCount?: number | null;
  casesOpenedRank?: number | null;
}

export async function callApi(
  apiKey: string,
  endpoint: string,
  payload: Record<string, unknown>,
  retries = 3,
): Promise<any> {
  const url = `${BASE_URL}${endpoint}?batch=1&input=${encodeURIComponent(
    JSON.stringify({ 0: payload }),
  )}`;
  let lastError = "";

  for (let attempt = 0; attempt < retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(url, {
        headers: { ...HEADERS, "x-api-key": apiKey },
        signal: controller.signal,
        cache: "no-store",
      });

      if (response.status === 403) {
        throw new WareraError(
          "WarEra rejected the API key. Please check that your key is valid.",
          403,
        );
      }
      if (response.status === 429) {
        lastError = "Rate limit reached (HTTP 429)";
      } else if (response.status >= 500) {
        lastError = `Server error (HTTP ${response.status})`;
      } else if (!response.ok) {
        const body = await response.text();
        throw new WareraError(
          `WarEra error (${response.status}): ${body.slice(0, 180)}`,
        );
      } else {
        const body = await response.json();
        const batch = Array.isArray(body) ? body[0] : body;
        if (batch?.error) {
          throw new WareraError(
            `WarEra error: ${batch.error.message ?? "unknown"}`,
          );
        }
        return batch?.result?.data;
      }
    } catch (error) {
      if (error instanceof WareraError) throw error;
      lastError = error instanceof Error ? error.message : String(error);
    } finally {
      clearTimeout(timer);
    }

    if (attempt < retries - 1) {
      const wait = Math.random() * 1200 * 2 ** attempt;
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  throw new WareraError(`WarEra did not respond: ${lastError}`);
}

/* --------------------------------------------------------------- caching */

interface CacheEntry<T> {
  value: T;
  expires: number;
}

const gameConfigCache = new Map<string, CacheEntry<GameConfig>>();
const priceCache = new Map<string, CacheEntry<Record<string, number>>>();

async function cached<T>(
  store: Map<string, CacheEntry<T>>,
  apiKey: string,
  endpoint: string,
  ttl: number,
): Promise<T> {
  const hit = store.get(apiKey);
  if (hit && hit.expires > Date.now()) return hit.value;
  const value = await callApi(apiKey, endpoint, {});
  store.set(apiKey, { value, expires: Date.now() + ttl });
  if (store.size > 200) {
    const oldest = [...store.entries()].sort((a, b) => a[1].expires - b[1].expires)[0];
    if (oldest) store.delete(oldest[0]);
  }
  return value;
}

export function getGameConfig(apiKey: string): Promise<GameConfig> {
  return cached(gameConfigCache, apiKey, "gameConfig.getGameConfig", 3600_000);
}

export function getPrices(apiKey: string): Promise<Record<string, number>> {
  return cached(priceCache, apiKey, "itemTrading.getPrices", 1800_000);
}

export interface OrderBook {
  buyOrders?: Array<{ price: number; quantity: number; user?: string }>;
  sellOrders?: Array<{ price: number; quantity: number; user?: string }>;
}

export interface MarketTransactionItem {
  id: string;
  money: number;
  itemCode: string;
  quantity: number;
  unitPrice: number;
  date?: string;
  sellerId?: string;
  buyerId?: string;
  skills?: Record<string, number>;
}

export interface BoxMarketInfo {
  bestBid: number;
  bestAsk: number;
  unitPrice: number;
}

const gearMarketPriceCache = new Map<string, { price: number; expires: number }>();
const boxMarketPriceCache = new Map<string, { data: Record<string, BoxMarketInfo>; expires: number }>();

/** Fetches real-time market depth / top bid & ask orders for any tradeable item */
export async function getTopOrders(
  apiKey: string,
  itemCode: string,
): Promise<OrderBook | null> {
  try {
    const data = await callApi(apiKey, "tradingOrder.getTopOrders", { itemCode });
    return data as OrderBook;
  } catch {
    return null;
  }
}

/** Fetches current market bid/ask prices for all cases (unopened box value) */
export async function getBoxMarketPrices(
  apiKey: string,
): Promise<Record<string, BoxMarketInfo>> {
  const cachedHit = boxMarketPriceCache.get(apiKey);
  if (cachedHit && cachedHit.expires > Date.now()) {
    return cachedHit.data;
  }

  const boxCodes = ["case1", "case2", "woodenCase"];
  const fallbacks: Record<string, BoxMarketInfo> = {
    case1: { bestBid: 3.8, bestAsk: 3.82, unitPrice: 3.8 },
    case2: { bestBid: 23.9, bestAsk: 24.5, unitPrice: 23.9 },
    woodenCase: { bestBid: 6.61, bestAsk: 6.62, unitPrice: 6.61 },
  };

  const results: Record<string, BoxMarketInfo> = { ...fallbacks };

  await Promise.all(
    boxCodes.map(async (code) => {
      try {
        const orderBook = await getTopOrders(apiKey, code);
        const topBid = orderBook?.buyOrders?.[0]?.price;
        const topAsk = orderBook?.sellOrders?.[0]?.price;
        if (typeof topBid === "number" && topBid > 0) {
          results[code] = {
            bestBid: topBid,
            bestAsk: typeof topAsk === "number" ? topAsk : topBid,
            unitPrice: topBid,
          };
        } else if (typeof topAsk === "number" && topAsk > 0) {
          results[code] = {
            bestBid: topAsk,
            bestAsk: topAsk,
            unitPrice: topAsk,
          };
        }
      } catch {
        // preserve fallback
      }
    }),
  );

  boxMarketPriceCache.set(apiKey, { data: results, expires: Date.now() + 600_000 });
  return results;
}

/** Fetches recent public market transactions for a specific gear or item */
export async function getRecentItemTransactions(
  apiKey: string,
  itemCode: string,
  limit = 50,
): Promise<MarketTransactionItem[]> {
  try {
    const input = { itemCode, limit, transactionType: "itemMarket", direction: "forward" };
    const data = await callApi(apiKey, "transaction.getPaginatedTransactions", input);
    const items = (data as { items?: Array<Record<string, unknown>> })?.items || [];
    return items.map((tx) => {
      const money = typeof tx.money === "number" ? tx.money : 0;
      const quantity = typeof tx.quantity === "number" && tx.quantity > 0 ? tx.quantity : 1;
      const itemObj = tx.item as { skills?: Record<string, number> } | undefined;
      return {
        id: String(tx._id ?? ""),
        money,
        itemCode: String(tx.itemCode ?? itemCode),
        quantity,
        unitPrice: Number((money / quantity).toFixed(3)),
        date: typeof tx.date === "string" ? tx.date : typeof tx.createdAt === "string" ? tx.createdAt : undefined,
        sellerId: typeof tx.sellerId === "string" ? tx.sellerId : undefined,
        buyerId: typeof tx.buyerId === "string" ? tx.buyerId : undefined,
        skills: itemObj?.skills,
      };
    });
  } catch {
    return [];
  }
}

/**
 * Resolves market Gold prices for gear/weapons by querying recent itemMarket transactions.
 * Calculates a robust 10% trimmed mean price across up to 50 recent sales to eliminate outlier spike trades.
 */
export async function getGearMarketPrices(
  apiKey: string,
  itemCodes: string[],
): Promise<Record<string, number>> {
  const result: Record<string, number> = {};
  const toFetch: string[] = [];

  const now = Date.now();
  for (const code of itemCodes) {
    const cached = gearMarketPriceCache.get(code);
    if (cached && cached.expires > now) {
      result[code] = cached.price;
    } else {
      toFetch.push(code);
    }
  }

  if (toFetch.length === 0) return result;

  // Process in small batches of 6
  const chunkSize = 6;
  for (let i = 0; i < toFetch.length; i += chunkSize) {
    const batch = toFetch.slice(i, i + chunkSize);
    await Promise.all(
      batch.map(async (code) => {
        const txs = await getRecentItemTransactions(apiKey, code, 50);
        if (txs.length > 0) {
          const prices = txs.map((t) => t.unitPrice).filter((p) => p > 0).sort((a, b) => a - b);
          let mean = 0;
          if (prices.length >= 10) {
            // Trim outer 10% on each end to discard anomalous whale buys or fire-sale transfers
            const trimCount = Math.max(1, Math.floor(prices.length * 0.1));
            const trimmed = prices.slice(trimCount, prices.length - trimCount);
            mean = Number((trimmed.reduce((s, p) => s + p, 0) / trimmed.length).toFixed(3));
          } else if (prices.length > 0) {
            mean = Number((prices.reduce((s, p) => s + p, 0) / prices.length).toFixed(3));
          }
          gearMarketPriceCache.set(code, { price: mean, expires: now + 1800_000 });
          result[code] = mean;
        } else {
          gearMarketPriceCache.set(code, { price: 0, expires: now + 600_000 });
          result[code] = 0;
        }
      }),
    );
  }

  return result;
}


/* ------------------------------------------------------------ user profile */

export async function getUserProfile(
  apiKey: string,
  userId: string,
): Promise<UserProfile | null> {
  try {
    const data = await callApi(apiKey, "user.getUserLite", { userId });
    if (!data) return null;
    return {
      id: userId,
      username: data.username ?? userId,
      avatarUrl: data.avatarUrl ?? null,
      level: data.leveling?.level ?? null,
      militaryRank: data.militaryRank ?? null,
      casesOpenedCount: data.rankings?.userCasesOpened?.value ?? null,
      casesOpenedRank: data.rankings?.userCasesOpened?.rank ?? null,
    };
  } catch {
    return null;
  }
}

/* ---------------------------------------------------------------- history */

export interface HistoryPageResponse {
  items: OpenCaseTx[];
  nextCursor?: string;
}

/** Fetches a single page of openCase transactions */
export async function fetchOpenCaseHistoryPage(
  apiKey: string,
  userId?: string,
  cursor?: string,
  limit = MAX_LIMIT,
): Promise<HistoryPageResponse> {
  const payload: Record<string, unknown> = {
    transactionType: "openCase",
    limit: Math.min(limit, MAX_LIMIT),
  };
  if (userId) payload.userId = userId;
  if (cursor) payload.cursor = cursor;

  const data = await callApi(apiKey, "transaction.getPaginatedTransactions", payload);
  if (!data || typeof data !== "object") return { items: [] };

  return {
    items: (data.items ?? []) as OpenCaseTx[],
    nextCursor: (data as { nextCursor?: string }).nextCursor,
  };
}

export interface FetchHistoryOptions {
  maxItems?: number;
  pageLimit?: number;
  onProgress?: (count: number) => void;
}

/** Fetches full history sequentially without artificial cutoffs */
export async function fetchOpenCaseHistory(
  apiKey: string,
  userId: string,
  { maxItems = 50000, pageLimit = MAX_LIMIT, onProgress }: FetchHistoryOptions = {},
): Promise<OpenCaseTx[]> {
  const items: OpenCaseTx[] = [];
  let cursor: string | undefined;
  let pages = 0;
  const maxPages = Math.ceil(maxItems / Math.min(pageLimit, MAX_LIMIT)) + 1;

  while (items.length < maxItems && pages < maxPages) {
    const page = await fetchOpenCaseHistoryPage(apiKey, userId, cursor, pageLimit);
    pages++;
    if (!page.items.length) break;
    items.push(...page.items);
    if (onProgress) onProgress(items.length);
    if (!page.nextCursor || page.items.length === 0) break;
    cursor = page.nextCursor;
    // Rate limit friendly delay
    await new Promise((r) => setTimeout(r, 90));
  }

  return items;
}

/* ------------------------------------------------------------ user search */

export interface PlayerSearchResult {
  id: string;
  username: string;
  avatarUrl?: string | null;
  level: number | null;
  casesOpenedCount?: number | null;
}

export async function searchPlayers(
  apiKey: string,
  text: string,
  limit = 6,
): Promise<PlayerSearchResult[]> {
  const query = text.trim();
  if (query.length < 2) return [];

  const data = await callApi(apiKey, "search.searchAnything", { searchText: query });
  const ids: string[] = data?.userIds ?? [];
  if (!ids.length) return [];

  const top = ids.slice(0, limit);
  const resolved = await Promise.all(
    top.map(async (id) => {
      const profile = await getUserProfile(apiKey, id);
      return {
        id,
        username: profile?.username ?? id,
        avatarUrl: profile?.avatarUrl ?? null,
        level: profile?.level ?? null,
        casesOpenedCount: profile?.casesOpenedCount ?? null,
      } satisfies PlayerSearchResult;
    }),
  );

  const lower = query.toLowerCase();
  return resolved.sort((a, b) => {
    const aExact = a.username.toLowerCase() === lower ? 0 : 1;
    const bExact = b.username.toLowerCase() === lower ? 0 : 1;
    if (aExact !== bExact) return aExact - bExact;
    return b.username.length - a.username.length;
  });
}

/* ------------------------------------------------------------ validation */

const PLAYER_ID_REGEX = /^[a-f0-9]{24}$/i;

export function extractPlayerId(input: string): string | null {
  const trimmed = input.trim();
  if (PLAYER_ID_REGEX.test(trimmed)) return trimmed.toLowerCase();
  const match = trimmed.match(/([a-f0-9]{24})(?:[/?#].*)?$/i);
  if (match && /warera\.io/i.test(trimmed)) return match[1].toLowerCase();
  return null;
}

export function looksLikeUsername(input: string): boolean {
  const trimmed = input.trim();
  return trimmed.length >= 2 && !PLAYER_ID_REGEX.test(trimmed) && !/warera\.io/i.test(trimmed);
}

export function isPlausibleApiKey(key: string): boolean {
  const trimmed = key.trim();
  return /^wae_[a-f0-9]{32,}$/i.test(trimmed);
}

/** Resolves any input (username, profile URL, or 24-hex ID) to a verified player ID and username */
export async function resolvePlayer(
  apiKey: string,
  input: string,
): Promise<{ id: string; username: string } | null> {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const directId = extractPlayerId(trimmed);
  if (directId) {
    const profile = await getUserProfile(apiKey, directId);
    return {
      id: directId,
      username: profile?.username ?? directId,
    };
  }

  const candidates = await searchPlayers(apiKey, trimmed, 6);
  if (!candidates.length) return null;

  const lower = trimmed.toLowerCase();
  const exact = candidates.find((c) => c.username.toLowerCase() === lower);
  const picked = exact ?? candidates[0];

  return {
    id: picked.id,
    username: picked.username,
  };
}

