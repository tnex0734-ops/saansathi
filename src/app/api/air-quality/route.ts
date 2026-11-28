import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAirContextBundle } from "@/lib/air-quality/normalise";
import { checkRateLimit } from "@/lib/utils/rate-limit";

const AirQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  label: z.string().trim().min(1).max(120),
  tz: z.string().trim().max(64).optional(),
  demo: z
    .enum(["live", "demo_severe_delhi", "demo_moderate_haze", "demo_stale_outage"])
    .optional(),
});

export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rate = checkRateLimit(`air:${ip}`, 45, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit reached for air-quality refresh. Please wait a minute." },
      { status: 429 }
    );
  }

  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = AirQuerySchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Valid latitude, longitude, and location label are required." },
      { status: 400 }
    );
  }

  const bundle = await getAirContextBundle({
    latitude: parsed.data.lat,
    longitude: parsed.data.lon,
    locationLabel: parsed.data.label,
    timezone: parsed.data.tz,
    demoScenario: parsed.data.demo,
  });

  return NextResponse.json(bundle, {
    headers: { "Cache-Control": "no-store" },
  });
}
