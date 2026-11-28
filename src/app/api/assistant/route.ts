import { NextRequest, NextResponse } from "next/server";
import { runSaansathiAssistant } from "@/lib/ai/gemini";
import { AssistantRequestSchema } from "@/lib/ai/schemas";
import { generateDeterministicPlan } from "@/lib/recommendations/rules";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import type { AirContextBundle } from "@/types/air-quality";
import type { HouseholdProfile } from "@/types/household";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rate = checkRateLimit(`assistant:${ip}`, 20, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Assistant rate limit reached. Please wait a moment before asking again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = AssistantRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Request validation failed. Ensure question and air context are properly formatted." },
      { status: 400 }
    );
  }

  const { mode, question, household, airContext } = parsed.data;

  // Recompute deterministic safety layer & allow-list strictly on the server so clients cannot bypass safety gates
  const syntheticProfile: HouseholdProfile = {
    location: {
      label: household.locationLabel,
      latitude: airContext.latitude,
      longitude: airContext.longitude,
      timezone: household.timezone,
      source: "manual_search",
    },
    schedule: {
      morningWindow: "07:30–09:30",
      middayWindow: "12:30–15:30",
      eveningWindow: "17:30–20:30",
      hasSchoolRun: household.hasSchoolRun,
      outdoorExerciseHabit: household.outdoorExerciseHabit,
    },
    commuteMode: household.commuteMode,
    commuteRoundTripKm: 10,
    cookingFuel: household.cookingFuel,
    kitchenExhaust: household.kitchenExhaust,
    purifierAvailability: household.purifierAvailability,
    budgetBand: household.budgetBand,
    extraCautionHousehold: household.extraCautionHousehold,
    language: household.language,
    setupCompleted: true,
    updatedAt: new Date().toISOString(),
  };

  const airBundle = airContext as AirContextBundle;
  const deterministicPlan = generateDeterministicPlan(airBundle, syntheticProfile);

  const result = await runSaansathiAssistant({
    mode,
    question,
    air: airBundle,
    household,
    deterministicPlan,
  });

  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}
