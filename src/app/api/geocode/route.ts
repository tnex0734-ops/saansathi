import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { searchLocations } from "@/lib/air-quality/providers/open-meteo-geocode";
import { checkRateLimit } from "@/lib/utils/rate-limit";

const GeocodeQuerySchema = z.object({
  q: z.string().trim().min(2).max(100),
});

export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rate = checkRateLimit(`geocode:${ip}`, 40, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many location searches. Please pause briefly and try again." },
      { status: 429 }
    );
  }

  const q = request.nextUrl.searchParams.get("q") ?? "";
  const parsed = GeocodeQuerySchema.safeParse({ q });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter at least 2 characters for a city or postcode." },
      { status: 400 }
    );
  }

  const outcome = await searchLocations(parsed.data.q);
  return NextResponse.json(outcome, {
    headers: { "Cache-Control": "no-store" },
  });
}
