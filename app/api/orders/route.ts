import { NextResponse } from "next/server";
import { chooseApiKey } from "@/lib/config";
import { getTopOrders, getRecentItemTransactions } from "@/lib/warera";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const itemCode = searchParams.get("itemCode");
  const suppliedKey = searchParams.get("apiKey") || "";

  if (!itemCode) {
    return NextResponse.json({ error: "Missing itemCode parameter" }, { status: 400 });
  }

  const apiKey = chooseApiKey(suppliedKey);
  if (!apiKey) {
    return NextResponse.json({ error: "No API key configured" }, { status: 401 });
  }

  try {
    const [orders, recentTransactions] = await Promise.all([
      getTopOrders(apiKey, itemCode),
      getRecentItemTransactions(apiKey, itemCode, 20),
    ]);

    const txPrices = recentTransactions.map((tx) => tx.unitPrice);
    const meanPrice =
      txPrices.length > 0
        ? Number((txPrices.reduce((a, b) => a + b, 0) / txPrices.length).toFixed(3))
        : null;

    return NextResponse.json({
      itemCode,
      orders,
      recentTransactions,
      meanPrice,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch orders" },
      { status: 500 },
    );
  }
}
