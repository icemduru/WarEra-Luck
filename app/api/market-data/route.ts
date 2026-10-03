import { NextResponse } from "next/server";
import { chooseApiKey } from "@/lib/config";
import {
  getGameConfig,
  getPrices,
  getGearMarketPrices,
  getBoxMarketPrices,
  getUserProfile,
  WareraError,
} from "@/lib/warera";
import { GEAR_TIERS, type ValueModel } from "@/lib/luck";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const apiKey = chooseApiKey(body.apiKey);
    if (!apiKey) {
      return NextResponse.json(
        { error: "No API key configured. Please paste your WarEra API key." },
        { status: 400 },
      );
    }

    const playerId = body.playerId ? String(body.playerId).trim() : "";

    // 1. Fetch config, prices, user profile, and box prices in parallel
    const [config, prices, profile, boxPrices] = await Promise.all([
      getGameConfig(apiKey),
      getPrices(apiKey),
      playerId ? getUserProfile(apiKey, playerId) : Promise.resolve(null),
      getBoxMarketPrices(apiKey),
    ]);

    // 2. Fetch all gear prices across tiers (server-side cached for 30 minutes)
    const allGearCodes = Object.values(GEAR_TIERS).flat();
    const gearPrices = await getGearMarketPrices(apiKey, allGearCodes);

    const values: ValueModel = {
      scrapPrice: prices.scraps ?? 0.2429,
      unitPrices: prices,
      gearPrices,
      boxPrices,
    };

    return NextResponse.json({
      config,
      values,
      profile,
    });
  } catch (err: unknown) {
    if (err instanceof WareraError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
