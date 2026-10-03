import { NextResponse } from "next/server";
import { chooseApiKey } from "@/lib/config";
import { searchPlayers, looksLikeUsername, WareraError } from "@/lib/warera";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || !body.query) {
      return NextResponse.json({ players: [] });
    }

    const query = String(body.query).trim();
    if (!looksLikeUsername(query)) {
      return NextResponse.json({ players: [] });
    }

    const apiKey = chooseApiKey(body.apiKey);
    if (!apiKey) {
      return NextResponse.json(
        { error: "No API key configured. Please enter your WarEra API key." },
        { status: 400 },
      );
    }

    const players = await searchPlayers(apiKey, query, 8);
    return NextResponse.json({ players });
  } catch (err: unknown) {
    if (err instanceof WareraError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to search players." },
      { status: 500 },
    );
  }
}
