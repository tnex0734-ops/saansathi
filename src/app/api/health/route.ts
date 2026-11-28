import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      providers: {
        openMeteoGeocoding: true,
        openMeteoAirQuality: true,
        ogdCpcbConfigured: Boolean(process.env.DATA_GOV_IN_API_KEY?.trim()),
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
        geminiPrimaryModel: process.env.GEMINI_MODEL?.trim() || "gemini-4-hydrogen",
        geminiFallbackModel: process.env.GEMINI_FALLBACK_MODEL?.trim() || "gemini-3.8-flash",
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
