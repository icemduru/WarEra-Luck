import { NextResponse } from "next/server";
import { chooseApiKey } from "@/lib/config";
import {
  analyzePlayerHistory,
  classifyTransaction,
  type DetailedOpening,
  type ValueModel,
} from "@/lib/luck";
import {
  extractPlayerId,
  resolvePlayer,
  fetchOpenCaseHistory,
  getGameConfig,
  getPrices,
  getGearMarketPrices,
  getBoxMarketPrices,
  getUserProfile,
  isPlausibleApiKey,
  type OpenCaseTx,
  WareraError,
} from "@/lib/warera";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DEFAULT_FETCH_LIMIT = 1500;
const HARD_FETCH_LIMIT = 5000;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const suppliedKey = (body.apiKey ?? "").trim();
    if (suppliedKey && !isPlausibleApiKey(suppliedKey)) {
      return NextResponse.json(
        { error: "Invalid API key format. Expected wae_ followed by hex characters." },
        { status: 400 },
      );
    }

    const apiKey = chooseApiKey(suppliedKey);
    if (!apiKey) {
      return NextResponse.json(
        { error: "No API key configured. Please paste your WarEra API key." },
        { status: 400 },
      );
    }

    const rawPlayerInput = String(body.player ?? body.userId ?? "").trim();
    if (!rawPlayerInput) {
      return NextResponse.json(
        { error: "Please enter a player username or profile URL." },
        { status: 400 },
      );
    }

    const resolved = await resolvePlayer(apiKey, rawPlayerInput);
    if (!resolved) {
      return NextResponse.json(
        { error: `Could not find a WarEra player matching "${rawPlayerInput}". Please check spelling.` },
        { status: 404 },
      );
    }
    const playerId = resolved.id;

    // 1. Fetch game config, current market prices, and box market prices in parallel
    const [config, prices, profile, boxPrices] = await Promise.all([
      getGameConfig(apiKey),
      getPrices(apiKey),
      getUserProfile(apiKey, playerId),
      getBoxMarketPrices(apiKey),
    ]);

    // 2. Obtain transactions: either client provided them, or we fetch them
    let rawTransactions: OpenCaseTx[] = [];
    if (Array.isArray(body.transactions) && body.transactions.length > 0) {
      rawTransactions = body.transactions;
    } else {
      const rawLimit = Number(body.maxItems);
      const maxItems = Math.min(
        Math.max(Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : DEFAULT_FETCH_LIMIT, 50),
        HARD_FETCH_LIMIT,
      );
      rawTransactions = await fetchOpenCaseHistory(apiKey, playerId, { maxItems });
    }

    if (!rawTransactions.length) {
      return NextResponse.json(
        {
          error:
            "No case openings found for this player in the public transaction history. Please verify the username or ensure this account has opened cases.",
        },
        { status: 404 },
      );
    }

    // 3. Resolve real market prices for all tradable gear/weapons from recent market transactions
    const gearCodes = [
      ...new Set(
        rawTransactions
          .filter((tx) => tx.itemCode !== "toolbox" && config.items[tx.item?.code ?? ""]?.type !== "tool")
          .map((tx) => tx.item?.code)
          .filter((c): c is string => typeof c === "string" && Boolean(c)),
      ),
    ];
    const gearPrices = await getGearMarketPrices(apiKey, gearCodes);

    const values: ValueModel = {
      scrapPrice: prices.scraps ?? 0.2429,
      unitPrices: prices,
      gearPrices,
      boxPrices,
    };

    // 4. Classify and compute values for all openings
    const classified: DetailedOpening[] = [];
    for (const tx of rawTransactions) {
      const drop = classifyTransaction(tx, config, values);
      if (drop) classified.push(drop);
    }


    if (!classified.length) {
      return NextResponse.json(
        {
          error:
            "Found case transactions, but could not determine item rarities. Game items may have updated.",
        },
        { status: 422 },
      );
    }

    // 4. Run statistical and history analytics
    const report = analyzePlayerHistory(playerId, classified, profile, values);

    return NextResponse.json({
      report,
      configItemsCount: Object.keys(config.items).length,
      scannedCount: rawTransactions.length,
      usedDefaultKey: !suppliedKey,
    });
  } catch (err: unknown) {
    if (err instanceof WareraError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `Error analyzing history: ${msg}` },
      { status: 500 },
    );
  }
}
