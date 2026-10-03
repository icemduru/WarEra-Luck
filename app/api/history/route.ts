import { NextResponse } from "next/server";
import { chooseApiKey } from "@/lib/config";
import { fetchOpenCaseHistoryPage, resolvePlayer, WareraError } from "@/lib/warera";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || !body.userId) {
      return NextResponse.json(
        { error: "userId is required to fetch history." },
        { status: 400 },
      );
    }

    const apiKey = chooseApiKey(body.apiKey);
    if (!apiKey) {
      return NextResponse.json(
        { error: "No API key available. Please enter your WarEra API key." },
        { status: 400 },
      );
    }

    const { cursor, limit = 100 } = body;
    let targetUserId = String(body.userId).trim();

    if (!/^[a-f0-9]{24}$/i.test(targetUserId)) {
      const resolved = await resolvePlayer(apiKey, targetUserId);
      if (!resolved) {
        return NextResponse.json(
          { error: `Could not find player "${targetUserId}". Please check spelling.` },
          { status: 404 },
        );
      }
      targetUserId = resolved.id;
    }

    const page = await fetchOpenCaseHistoryPage(apiKey, targetUserId, cursor, Number(limit));

    return NextResponse.json(page);
  } catch (err: unknown) {
    if (err instanceof WareraError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to fetch transactions." },
      { status: 500 },
    );
  }
}
