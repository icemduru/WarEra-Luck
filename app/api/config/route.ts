import { NextResponse } from "next/server";
import { hasDefaultKey } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    hasDefaultKey: hasDefaultKey(),
  });
}
