import type { AirContextBundle } from "@/types/air-quality";
import type { HouseholdProfile } from "@/types/household";
import type {
  DeterministicPlanResult,
  PlannedAction,
  RecommendationId,
  SafetyPosture,
} from "@/types/recommendations";
import { getIndiaAqiBand } from "@/lib/air-quality/provenance";
import { formatHourLabel } from "@/lib/utils/format";

export function evaluateSafetyPosture(air: AirContextBundle): {
  posture: SafetyPosture;
  headline: string;
  summary: string;
  dataLimitationBanner: string;
  blockedActivities: string[];
} {
  const official = air.officialAqi;
  const validAqi =
    typeof official.aqiValue === "number" &&
    Number.isFinite(official.aqiValue) &&
    official.aqiValue >= 0 &&
    official.aqiValue <= 1000
      ? official.aqiValue
      : undefined;
  const hasFreshOfficial =
    official.status === "available" &&
    official.quality === "valid" &&
    (validAqi !== undefined || official.advisoryLevel !== "none");

  if (
    hasFreshOfficial &&
    (official.advisoryLevel === "severe" || (validAqi !== undefined && validAqi >= 401))
  ) {
    return {
      posture: "severe_advisory",
      headline: `Severe official advisory (${validAqi ?? "401+"} ${official.band ?? "Severe"})`,
      summary:
        "Strenuous outdoor exercise, school outdoor sports, and active outdoor commuting (walking/cycling) are blocked by Saansathi safety rules. Shift routines indoors and follow local authority advisories.",
      dataLimitationBanner: air.isDemo
        ? "Simulated Severe CPCB advisory (DEMO DATA — NOT LIVE) active for safety verification."
        : "Verified official Severe AQI advisory active.",
      blockedActivities: [
        "strenuous_outdoor_exercise",
        "outdoor_school_sports",
        "active_outdoor_commute",
      ],
    };
  }

  if (
    hasFreshOfficial &&
    (official.advisoryLevel === "very_poor" ||
      official.advisoryLevel === "poor" ||
      (validAqi !== undefined && validAqi >= 201))
  ) {
    const band =
      official.band ??
      (validAqi !== undefined ? getIndiaAqiBand(validAqi) : "Poor/Very Poor");
    return {
      posture: "high_pollution_caution",
      headline: `High-pollution caution (${validAqi ?? ""} ${band})`.trim(),
      summary:
        "Avoid strenuous outdoor exercise and school sports. Prioritise indoor source control and enclosed or low-exertion travel.",
      dataLimitationBanner: air.isDemo
        ? "Simulated high-pollution official reading (DEMO DATA — NOT LIVE)."
        : "Official high-pollution advisory active.",
      blockedActivities: [
        "strenuous_outdoor_exercise",
        "outdoor_school_sports",
      ],
    };
  }

  if (
    hasFreshOfficial &&
    (validAqi !== undefined || official.advisoryLevel === "moderate")
  ) {
    const aqiRounded = validAqi !== undefined ? Math.round(validAqi) : undefined;
    const band =
      official.band ??
      (aqiRounded !== undefined ? getIndiaAqiBand(aqiRounded) : "Moderate");
    const isModerate = band === "Moderate" || official.advisoryLevel === "moderate";
    const valuePrefix = aqiRounded !== undefined ? `${aqiRounded} ` : "";

    return {
      posture: "elevated_trend",
      headline: isModerate
        ? `Official AQI ${valuePrefix}(${band}) — moderate caution`
        : `Official AQI ${valuePrefix}(${band}) — keep everyday air habits`,
      summary: isModerate
        ? `Official CPCB ${band} conditions still involve noticeable pollution exposure—especially near traffic and for sensitive household members. Prefer cleaner daytime hours for outdoor exertion and keep indoor smoke sources controlled.`
        : `Official CPCB ${band} conditions place ambient air in a lower index band, though roadside exhaust and indoor smoke (cooking, incense, coils) still cause exposure. Keep kitchen exhaust running and check official updates before intense outdoor sport.`,
      dataLimitationBanner: air.isDemo
        ? `Simulated official ${band} AQI reading (DEMO DATA — NOT LIVE). Even lower or moderate AQI bands do not make roadside or indoor smoke harmless.`
        : `Official CPCB ${band} AQI active. Lower AQI bands reduce outdoor concern, but never mean air pollution or indoor smoke is harmless.`,
      blockedActivities: [],
    };
  }

  const validModelPm25 = air.modelCurrentReadings.find(
    (r) => r.pollutant === "PM2.5" && r.quality === "valid"
  );
  const validStationPm25 = air.stationObservations.find(
    (r) => r.pollutant === "PM2.5" && r.quality === "valid"
  );
  const hasAnyValidTrend =
    Boolean(validModelPm25) ||
    Boolean(validStationPm25) ||
    air.hourlyForecast.some((h) => h.quality === "valid" && h.pm25 !== null);

  if (!hasAnyValidTrend) {
    return {
      posture: "unverified_conditions",
      headline: "Air conditions cannot be verified right now",
      summary:
        "Current or fresh readings are missing or stale. Saansathi cannot verify outdoor conditions as safe—check your official local CPCB/SPCB advisory before outdoor exercise or active commuting.",
      dataLimitationBanner:
        "Official CPCB AQI and fresh forecast/station data are unavailable or stale. Showing conservative indoor and verification steps only.",
      blockedActivities: ["unverified_active_outdoor_commute"],
    };
  }

  const refValue = validStationPm25?.value ?? validModelPm25?.value ?? 0;
  const sourceWord = validStationPm25 ? "station pollutant telemetry" : "modelled forecast";

  return {
    posture: "elevated_trend",
    headline:
      refValue >= 90
        ? "Elevated pollution trend — plan cautiously and verify local bulletin"
        : "Official CPCB AQI unavailable — modelled trend for planning only",
    summary: `Based on ${sourceWord} (not a verified composite CPCB AQI), treat outdoor conditions cautiously: prefer lower-trend daytime hours for necessary errands and check official advisories before vigorous outdoor sport.`,
    dataLimitationBanner:
      "Official CPCB AQI is unavailable here. Modelled Open-Meteo/CAMS values and raw station readings are relative planning context—never a certification that air is safe.",
    blockedActivities:
      refValue >= 150
        ? ["strenuous_outdoor_exercise", "active_outdoor_commute"]
        : [],
  };
}

export function findBestVentilationWindow(air: AirContextBundle): {
  windowLabel: string;
  basis: string;
  isVerifiedSafe: false;
} {
  const validHours = air.hourlyForecast.filter(
    (h) => h.quality === "valid" && typeof h.pm25 === "number"
  );

  if (validHours.length < 3) {
    return {
      windowLabel: "Check local conditions before opening windows",
      basis:
        "Fresh hourly forecast curve is unavailable or stale; always keep kitchen combustion exhaust safe rather than sealing cooking areas.",
      isVerifiedSafe: false,
    };
  }

  const firstDay = validHours.slice(0, 24);
  const daytime = firstDay.filter((point) => {
    const hh = Number(formatHourLabel(point.time).slice(0, 2));
    return hh >= 9 && hh <= 17;
  });

  const pool = daytime.length >= 2 ? daytime : firstDay;
  let bestIndex = 0;
  let bestAvg = Number.POSITIVE_INFINITY;

  for (let i = 0; i < pool.length - 1; i++) {
    const a = pool[i]?.pm25;
    const b = pool[i + 1]?.pm25;
    if (typeof a === "number" && typeof b === "number") {
      const avg = (a + b) / 2;
      if (avg < bestAvg) {
        bestAvg = avg;
        bestIndex = i;
      }
    }
  }

  const start = pool[bestIndex];
  const end = pool[Math.min(bestIndex + 2, pool.length - 1)];
  if (!start || !end) {
    return {
      windowLabel: "Midday relative dip (verify outdoors first)",
      basis: "Insufficient contiguous daytime points to pick a single window.",
      isVerifiedSafe: false,
    };
  }

  return {
    windowLabel: `${formatHourLabel(start.time)}–${formatHourLabel(end.time)} (relative forecast dip)`,
    basis: `Lowest modelled daytime PM2.5 trend (~${Math.round(bestAvg)} µg/m³ grid model estimate). This is relative context only, not a guarantee that outdoor air is clean.`,
    isVerifiedSafe: false,
  };
}

export function computeAllowedRecommendationIds(
  posture: SafetyPosture,
  profile: HouseholdProfile
): RecommendationId[] {
  const base: RecommendationId[] = [
    "R01",
    "R02",
    "R04",
    "R05",
    "R06",
    "R07",
    "R08",
    "R10",
    "R11",
    "R12",
  ];

  // R03 (shifting necessary outdoor errands to lower-pollution forecast window) is allowed when trend data exists and not severe lockdown
  if (posture !== "severe_advisory" && posture !== "unverified_conditions") {
    base.push("R03");
  }

  // R09 (purifier/CADR) allowed when purifier exists or budget allows optional purchase, never pushed ahead of free source control
  if (profile.purifierAvailability === "hepa_available" || profile.budgetBand !== "free_only") {
    base.push("R09");
  }

  return base;
}

function getCommuteWhyText(
  profile: HouseholdProfile,
  isSevereOrHigh: boolean
): string {
  if (!isSevereOrHigh) {
    return `Morning hours frequently hold trapped winter emissions around ${profile.schedule.morningWindow}. Consolidating or sharing enclosed trips cuts solo kilometres without adding outdoor exertion.`;
  }
  if (profile.commuteMode === "two_wheeler" || profile.commuteMode === "walk_cycle") {
    return `Your usual mode (${profile.commuteMode.replace("_", " ")}) increases direct roadside exposure during a high-risk advisory; Saansathi restricts active outdoor travel suggestions here.`;
  }
  if (profile.commuteMode === "car_solo") {
    return "Replacing solo vehicle trips with carpooling, enclosed transit, or remote work avoids adding tailpipe pollution while protecting passengers.";
  }
  return "Keeping trips enclosed and consolidated reduces morning rush-hour exposure and idling emissions.";
}

function getCommuteSteps(
  profile: HouseholdProfile,
  isBlockedActiveTravel: boolean
): string[] {
  if (profile.commuteMode === "work_from_home") {
    return [
      "Keep essential morning errands bundled into a single short trip rather than multiple peak-hour outings.",
      "Check the official local AQI bulletin before stepping out.",
    ];
  }
  if (isBlockedActiveTravel) {
    return [
      "Choose enclosed public transit (metro/bus), a shared carpool, or remote work instead of walking, cycling, or an unshielded commute.",
      "Switch off engines at red lights and pick-up queues to cut roadside idling.",
      "If you replaced a solo drive/ride today, enter the round-trip km when logging.",
    ];
  }
  return [
    "Prefer enclosed transit or carpooling over solo driving where available.",
    "Avoid engine idling during morning drop-offs and traffic stops.",
    "Verify your official local AQI before choosing an active outdoor commute.",
  ];
}

function buildMorningCommuteAction(
  profile: HouseholdProfile,
  posture: SafetyPosture,
  isSevereOrHigh: boolean,
  isBlockedActiveTravel: boolean
): PlannedAction {
  return {
    id: "plan-morning-commute",
    recommendationId: "R11",
    timeBlock: "morning_commute",
    timeWindow: profile.schedule.morningWindow,
    title: isBlockedActiveTravel
      ? "Use enclosed transit, carpool, or remote work; skip outdoor active commute"
      : "Consolidate morning commute & eliminate idling",
    whyForThisFamily: getCommuteWhyText(profile, isSevereOrHigh),
    saferAlternative:
      profile.commuteMode === "two_wheeler" || profile.commuteMode === "walk_cycle"
        ? "Alternative: Enclosed metro/AC bus, shared carpool, or working remotely if permitted."
        : undefined,
    steps: getCommuteSteps(profile, isBlockedActiveTravel),
    effort: "medium",
    cost: "free",
    impactType: "vehicle_km_avoided",
    impactExplanation:
      "Counts solo vehicle kilometres you explicitly report replacing (no invented emissions factors).",
    evidenceIds: ["EVID-WHO-2024", "EVID-NCDC-2021"],
    ruleReason: isBlockedActiveTravel
      ? `Safety gate (${posture}): active outdoor commuting blocked; enclosed/consolidated travel prioritised.`
      : `Routine fit: morning commute window (${profile.schedule.morningWindow}) for ${profile.commuteMode}.`,
    supportsVehicleKmInput: true,
    countsAsOutdoorReschedule: false,
  };
}

function buildSchoolWorkAction(
  air: AirContextBundle,
  profile: HouseholdProfile
): PlannedAction {
  const hasOfficialValid =
    air.officialAqi.status === "available" && air.officialAqi.quality === "valid";
  return {
    id: "plan-school-work",
    recommendationId: "R01",
    timeBlock: "school_work",
    timeWindow: profile.schedule.hasSchoolRun
      ? `${profile.schedule.morningWindow} · School run`
      : "Mid-morning",
    title: profile.schedule.hasSchoolRun
      ? "Verify official local AQI & keep school pick-up queues idle-free"
      : "Verify local official AQI bulletin before midday outdoor plans",
    whyForThisFamily: hasOfficialValid
      ? `Official status is ${air.officialAqi.band ?? "active"}; confirm school outdoor-assembly guidance and keep drop-off zones engine-off.`
      : "Saansathi shows modelled, stale, or raw station context only—checking your official local CPCB/SPCB advisory prevents relying on incomplete proxy data.",
    saferAlternative: profile.schedule.hasSchoolRun
      ? "Alternative: Request indoor recess/assembly during high-pollution advisories."
      : undefined,
    steps: [
      "Check your city’s official CPCB Sameer / state pollution bulletin.",
      profile.schedule.hasSchoolRun
        ? "Ask children to stay in enclosed classrooms rather than outdoor playgrounds during high smog."
        : "Keep any unavoidable outdoor tasks short during high-smog mornings.",
    ],
    effort: "low",
    cost: "free",
    impactType: "routine_completed",
    impactExplanation: "Counts as 1 verified routine check completed for the household.",
    evidenceIds: ["EVID-CPCB-NAQI", "EVID-WHO-2024"],
    ruleReason:
      air.officialAqi.status === "unavailable"
        ? "Mandatory verification rule: official CPCB AQI unavailable."
        : "Advisory alignment rule for school/work window.",
    supportsVehicleKmInput: false,
    countsAsOutdoorReschedule: false,
  };
}

function buildMiddayVentilationAction(
  profile: HouseholdProfile,
  ventilation: DeterministicPlanResult["bestVentilationWindow"],
  isSevereOrHigh: boolean
): PlannedAction {
  return {
    id: "plan-midday-ventilation",
    recommendationId: "R08",
    timeBlock: "midday_ventilation",
    timeWindow: ventilation.windowLabel,
    title: isSevereOrHigh
      ? "Keep exterior windows closed during smog peaks; damp-mop instead of dry sweeping"
      : "Briefly air rooms only in the lowest-trend window & damp-mop dust",
    whyForThisFamily: `${ventilation.basis} Staying indoors only helps when indoor dust and smoke aren't stirred up.`,
    saferAlternative: isSevereOrHigh
      ? "Alternative: Keep windows closed against heavy outdoor haze while maintaining safe kitchen exhaust during cooking."
      : undefined,
    steps: isSevereOrHigh
      ? [
          "Keep exterior doors/windows shut during stagnant outdoor smog peaks (except safe cooking exhaust).",
          "Damp mop floors and wipe window sills instead of dry sweeping.",
          ...(profile.purifierAvailability === "hepa_available"
            ? ["Run your HEPA purifier in the main occupied room with doors shut (avoid any ioniser/ozone mode)."]
            : ["Eliminate indoor incense, mosquito coils, and tobacco smoke to keep indoor air cleaner for free."]),
        ]
      : [
          `If outdoor visibility and local advisories allow, open cross-windows briefly around ${ventilation.windowLabel}.`,
          "Close windows again before evening traffic and temperature inversion build up.",
          "Use a damp cloth/mop for dust rather than dry brooming.",
        ],
    effort: "low",
    cost: "free",
    impactType: "indoor_source_control",
    impactExplanation: "Counts as 1 indoor source/ventilation action completed.",
    evidenceIds: ["EVID-WHO-2024", "EVID-EPA-IAQ-CLEANERS", "EVID-NCDC-2025"],
    ruleReason:
      "Location-aware ventilation rule: tailored to forecast curve instead of fixed universal clock timing, preserving combustion exhaust safety.",
    supportsVehicleKmInput: false,
    countsAsOutdoorReschedule: false,
  };
}

function buildCookingWindowAction(profile: HouseholdProfile): PlannedAction {
  const cookingActionId: RecommendationId =
    profile.cookingFuel === "solid_fuel_mixed" ? "R05" : "R06";
  const hasMechanicalExhaust =
    profile.kitchenExhaust === "chimney_outdoor" || profile.kitchenExhaust === "exhaust_fan";

  return {
    id: "plan-cooking-window",
    recommendationId: cookingActionId,
    timeBlock: "cooking_window",
    timeWindow: "Meal prep (lunch & dinner)",
    title:
      profile.cookingFuel === "solid_fuel_mixed"
        ? "Keep children & older adults away from cooking smoke; improve outdoor venting"
        : "Vent cooking smoke outdoors & keep vulnerable members clear of tadka/frying",
    whyForThisFamily: hasMechanicalExhaust
      ? "Even clean gas cooking releases fine particles and NO2 during frying; outdoor exhaust protects the rest of the home."
      : "Without an outdoor chimney/exhaust fan, cracking a kitchen window while shutting the bedroom/living door prevents smoke from spreading indoors.",
    steps: [
      "Turn on your outdoor-venting chimney or exhaust fan before lighting the stove and run it 15 minutes after cooking.",
      profile.kitchenExhaust === "window_only" || profile.kitchenExhaust === "none_unknown"
        ? "Never seal a gas or combustion kitchen completely airtight—crack a kitchen window and close the inner kitchen door."
        : "Keep lids on pots when simmering to reduce moisture and aerosol smoke.",
      profile.extraCautionHousehold
        ? "Seat young children, older adults, and extra-caution family members in another room while frying."
        : "Avoid burning incense or dhoop in the evening alongside cooking fumes.",
    ],
    effort: "low",
    cost: "free",
    impactType: "indoor_source_control",
    impactExplanation: "Counts as 1 indoor cooking-smoke control action completed.",
    evidenceIds: ["EVID-NCDC-2025", "EVID-EPA-IAQ-CLEANERS"],
    ruleReason: `Cooking safety rule: fuel=${profile.cookingFuel}, exhaust=${profile.kitchenExhaust}. Never blocks combustion ventilation.`,
    supportsVehicleKmInput: false,
    countsAsOutdoorReschedule: false,
  };
}

function buildExerciseBlockAction(
  profile: HouseholdProfile,
  posture: SafetyPosture,
  isSevereOrHigh: boolean
): PlannedAction {
  const exerciseRecId: RecommendationId =
    isSevereOrHigh || posture === "unverified_conditions" || profile.extraCautionHousehold
      ? "R02"
      : "R03";
  const wantsOutdoorExercise = profile.schedule.outdoorExerciseHabit !== "none";

  const timeWindow =
    profile.schedule.outdoorExerciseHabit === "morning"
      ? "Morning exercise slot"
      : profile.schedule.outdoorExerciseHabit === "evening"
        ? "Evening exercise slot"
        : profile.schedule.eveningWindow;

  const whyForThisFamily =
    exerciseRecId === "R02"
      ? isSevereOrHigh
        ? "Strenuous outdoor breathing increases particulate intake during official high-pollution advisories; indoor movement avoids peak outdoor smog."
        : "Without verified safe official AQI (or with extra-caution household members), shifting vigorous exercise indoors is the protective default."
      : wantsOutdoorExercise
        ? "Evening and early-morning winter inversions often trap higher PM2.5; lighter activity during the midday forecast dip reduces overlap with peaks."
        : "Keeping physical activity indoors avoids evening traffic and inversion smog.";

  return {
    id: "plan-exercise-block",
    recommendationId: exerciseRecId,
    timeBlock: "exercise_block",
    timeWindow,
    title:
      exerciseRecId === "R02"
        ? "Move outdoor exercise indoors or reschedule today"
        : "Shift unavoidable outdoor walks to daytime dip; avoid vigorous peak exertion",
    whyForThisFamily,
    saferAlternative:
      "Alternative: 20–30 minutes of indoor stretching, yoga, stairs, or bodyweight mobility in a smoke-free room.",
    steps: [
      "Skip outdoor running, vigorous cycling, or playground sports during peak morning/evening smog.",
      "Do light-to-moderate indoor movement away from incense or kitchen smoke.",
      "If anyone experiences wheezing, chest tightness, or worsening shortness of breath, stop exertion and seek medical evaluation.",
    ],
    effort: "medium",
    cost: "free",
    impactType: "exposure_opportunity",
    impactExplanation:
      "Logs 1 outdoor activity block rescheduled (behaviour proxy, not measured lung dose).",
    evidenceIds: ["EVID-WHO-2024", "EVID-NCDC-2021"],
    ruleReason:
      exerciseRecId === "R02"
        ? `Safety gate (${posture}, extraCaution=${profile.extraCautionHousehold}): strenuous outdoor exercise blocked.`
        : "Relative forecast timing rule with explicit uncertainty note.",
    supportsVehicleKmInput: false,
    countsAsOutdoorReschedule: true,
  };
}

function buildEveningIndoorAction(profile: HouseholdProfile): PlannedAction {
  const hasHepa = profile.purifierAvailability === "hepa_available";
  return {
    id: "plan-evening-indoor",
    recommendationId: "R04",
    timeBlock: "evening_errands",
    timeWindow: profile.schedule.eveningWindow,
    title: "Keep evenings smoke-free (no coils, incense, or leaf burning)",
    whyForThisFamily:
      profile.budgetBand === "free_only" || !hasHepa
        ? "Controlling indoor smoke is free and often matters more than gadgets when windows stay shut overnight."
        : "Skipping evening coils/incense prevents overloading your bedroom HEPA filter overnight.",
    steps: [
      "Use plug-in liquid vaporisers or window mesh/bed nets instead of smouldering mosquito coils or incense.",
      "Confirm apartment/RWA dry leaves are bagged rather than burned at dusk.",
      ...(hasHepa
        ? ["Run bedroom HEPA purifier (with any ioniser/ozone mode OFF) 45 minutes before sleep."]
        : ["Wipe bedroom surfaces with a damp cloth before bedtime."]),
    ],
    effort: "low",
    cost: "free",
    impactType: "indoor_source_control",
    impactExplanation: "Counts as 1 indoor source-control action completed.",
    evidenceIds: ["EVID-NCDC-2021", "EVID-EPA-IAQ-OZONE"],
    ruleReason:
      "Source-control-first hierarchy (free actions prioritised ahead of optional purifier purchases).",
    supportsVehicleKmInput: false,
    countsAsOutdoorReschedule: false,
  };
}

function buildOptionalHepaAction(): PlannedAction {
  return {
    id: "plan-hepa-check",
    recommendationId: "R09",
    timeBlock: "evening_errands",
    timeWindow: "Bedtime prep",
    title: "Check HEPA filter pre-mesh & keep bedroom door closed while running",
    whyForThisFamily:
      "You indicated a HEPA purifier is available; proper room sizing (CADR) and closing doors helps it clean bedroom air without ozone emissions.",
    steps: [
      "Vacuum dust from the outer pre-filter mesh weekly.",
      "Keep doors/windows closed in the room where the HEPA purifier runs (while keeping kitchen/combustion rooms separate).",
      "Confirm any ioniser/UV-ozone switch stays OFF.",
    ],
    effort: "low",
    cost: "low",
    impactType: "routine_completed",
    impactExplanation: "Counts as 1 clean-air routine completed (does not claim % indoor PM reduction).",
    evidenceIds: ["EVID-EPA-IAQ-CLEANERS", "EVID-EPA-IAQ-OZONE"],
    ruleReason: "Purifier maintenance rule (supplemental to source control).",
    supportsVehicleKmInput: false,
    countsAsOutdoorReschedule: false,
  };
}

export function generateDeterministicPlan(
  air: AirContextBundle,
  profile: HouseholdProfile
): DeterministicPlanResult {
  const safety = evaluateSafetyPosture(air);
  const ventilation = findBestVentilationWindow(air);
  const allowedRecommendationIds = computeAllowedRecommendationIds(
    safety.posture,
    profile
  );

  const isSevereOrHigh =
    safety.posture === "severe_advisory" ||
    safety.posture === "high_pollution_caution";
  const isBlockedActiveTravel =
    safety.blockedActivities.includes("active_outdoor_commute") ||
    safety.posture === "unverified_conditions";

  const actions: PlannedAction[] = [
    buildMorningCommuteAction(profile, safety.posture, isSevereOrHigh, isBlockedActiveTravel),
    buildSchoolWorkAction(air, profile),
    buildMiddayVentilationAction(profile, ventilation, isSevereOrHigh),
    buildCookingWindowAction(profile),
    buildExerciseBlockAction(profile, safety.posture, isSevereOrHigh),
    buildEveningIndoorAction(profile),
  ];

  // Supplemental HEPA guidance ONLY when purifier exists and allow-list permits R09
  if (
    allowedRecommendationIds.includes("R09") &&
    profile.purifierAvailability === "hepa_available"
  ) {
    actions.push(buildOptionalHepaAction());
  }

  return {
    safetyPosture: safety.posture,
    safetyHeadline: safety.headline,
    safetySummary: safety.summary,
    dataLimitationBanner: safety.dataLimitationBanner,
    blockedActivities: safety.blockedActivities,
    bestVentilationWindow: ventilation,
    allowedRecommendationIds,
    actions,
    extraCautionNote: profile.extraCautionHousehold
      ? "Extra-caution household setting is active: conservative indoor options are prioritised. Saansathi does not provide medical advice—consult a clinician for personal plans and seek urgent medical care immediately for severe or worsening breathing symptoms."
      : undefined,
  };
}
