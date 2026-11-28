import type { CommunityChallenge } from "@/types/impact";
import type { CuratedRecommendation, RecommendationId } from "@/types/recommendations";

export const RECOMMENDATION_LIBRARY: Record<RecommendationId, CuratedRecommendation> = {
  R01: {
    id: "R01",
    shortTitle: "Check official local AQI and advisories before outdoor plans",
    guidance:
      "Verify your city or state pollution control board AQI bulletin before strenuous outdoor plans, especially when only modelled trends are shown.",
    conditions: "Essential when official AQI is missing, stale, or local alerts are active.",
    evidenceIds: ["EVID-CPCB-NAQI", "EVID-WHO-2024"],
    category: "advisory",
    defaultEffort: "low",
    defaultCost: "free",
    defaultImpactType: "routine_completed",
  },
  R02: {
    id: "R02",
    shortTitle: "Move moderate-to-vigorous outdoor exercise indoors or reschedule",
    guidance:
      "During severe or high-pollution advisories, replace outdoor running, cycling, or school sports with indoor movement or postpone until official conditions improve.",
    conditions: "Use official high-risk/severe signal or extra-caution precaution; never recommend strenuous outdoor exercise under severe advisory.",
    evidenceIds: ["EVID-WHO-2024", "EVID-NCDC-2021"],
    category: "outdoor",
    defaultEffort: "medium",
    defaultCost: "free",
    defaultImpactType: "exposure_opportunity",
  },
  R03: {
    id: "R03",
    shortTitle: "Shift essential errands to lower-pollution forecast windows",
    guidance:
      "Use the day’s relative pollutant curve to schedule necessary outdoor errands outside morning and evening peak-concentration hours, while remembering forecasts do not guarantee safe air.",
    conditions: "Use labelled modelled forecast trend with explicit uncertainty note.",
    evidenceIds: ["EVID-WHO-2024", "EVID-OPEN-METEO-CAMS"],
    category: "outdoor",
    defaultEffort: "low",
    defaultCost: "free",
    defaultImpactType: "exposure_opportunity",
  },
  R04: {
    id: "R04",
    shortTitle: "Eliminate avoidable indoor smoke (incense, coils, tobacco, open flames)",
    guidance:
      "Skip agarbatti/incense, dhoop, mosquito coils, candles, and indoor smoking—especially when outdoor pollution keeps windows closed for longer periods.",
    conditions: "Prioritise source control before filtration on all polluted or uncertain days.",
    evidenceIds: ["EVID-NCDC-2021", "EVID-EPA-IAQ-CLEANERS", "EVID-WHO-2024"],
    category: "indoor_source",
    defaultEffort: "low",
    defaultCost: "free",
    defaultImpactType: "indoor_source_control",
  },
  R05: {
    id: "R05",
    shortTitle: "Keep children and older adults clear of cooking smoke; favour cleaner fuel",
    guidance:
      "Seat children, older adults, and sensitive household members in another room during tadka, frying, or solid-fuel cooking; use LPG/PNG or induction where accessible.",
    conditions: "Respect household fuel constraints without shaming; focus on distance and smoke separation.",
    evidenceIds: ["EVID-NCDC-2025", "EVID-NCDC-2021"],
    category: "indoor_source",
    defaultEffort: "low",
    defaultCost: "free",
    defaultImpactType: "indoor_source_control",
  },
  R06: {
    id: "R06",
    shortTitle: "Vent cooking emissions safely outdoors",
    guidance:
      "Run an outdoor-venting kitchen chimney or exhaust fan while cooking and for 15 minutes after, or crack a kitchen window with the kitchen door shut to protect living areas.",
    conditions: "Never keep a combustion kitchen sealed tightly; always balance outdoor conditions with CO/smoke safety.",
    evidenceIds: ["EVID-NCDC-2025", "EVID-EPA-IAQ-CLEANERS"],
    category: "ventilation",
    defaultEffort: "low",
    defaultCost: "free",
    defaultImpactType: "indoor_source_control",
  },
  R07: {
    id: "R07",
    shortTitle: "Damp mop and damp wipe surfaces instead of dry sweeping",
    guidance:
      "Dry brooms and feather dusters kick settled PM back into breathing zones; use a damp cloth or wet mop on floors and sills.",
    conditions: "Low-cost daily indoor dust control step.",
    evidenceIds: ["EVID-NCDC-2021"],
    category: "indoor_source",
    defaultEffort: "low",
    defaultCost: "free",
    defaultImpactType: "indoor_source_control",
  },
  R08: {
    id: "R08",
    shortTitle: "Time cross-ventilation for cleaner outdoor hours; close gaps during peaks",
    guidance:
      "Open windows briefly only when the outdoor trend dips relative to morning/evening peaks, and close exterior windows during peak smog—without blocking safe combustion exhaust.",
    conditions: "Tailor timing to location forecast; never prescribe a fixed universal clock time.",
    evidenceIds: ["EVID-WHO-2024", "EVID-EPA-IAQ-CLEANERS", "EVID-NCDC-2025"],
    category: "ventilation",
    defaultEffort: "low",
    defaultCost: "free",
    defaultImpactType: "routine_completed",
  },
  R09: {
    id: "R09",
    shortTitle: "Use HEPA filtration matched to room size (CADR) and maintain filters",
    guidance:
      "If you have or are considering a purifier, use true HEPA particle filtration sized to the bedroom’s CADR, keep doors closed while running it, and clean pre-filters/replace HEPA cartridges on schedule.",
    conditions: "Discuss as supplemental only; never push expensive purchases to free-only budget households.",
    evidenceIds: ["EVID-EPA-IAQ-CLEANERS", "EVID-WHO-2024"],
    category: "filtration",
    defaultEffort: "medium",
    defaultCost: "optional_purchase",
    defaultImpactType: "routine_completed",
  },
  R10: {
    id: "R10",
    shortTitle: "Avoid ozone generators and unverified ozone-emitting ionisers",
    guidance:
      "Do not run ozone generators in occupied homes, and switch off unverified ioniser/plasma features on air cleaners that can emit lung-irritating ozone.",
    conditions: "Important indoor air safety warning.",
    evidenceIds: ["EVID-EPA-IAQ-OZONE", "EVID-EPA-IAQ-CLEANERS"],
    category: "filtration",
    defaultEffort: "low",
    defaultCost: "free",
    defaultImpactType: "indoor_source_control",
  },
  R11: {
    id: "R11",
    shortTitle: "Combine trips, share rides, use enclosed transit, and avoid idling",
    guidance:
      "Consolidate errands into one trip, switch off vehicle engines at signals or school gates, or choose enclosed public transit / carpooling instead of solo driving.",
    conditions: "Only suggest outdoor walking/cycling when verified conditions permit; during severe/unknown alerts focus on transit, carpool, remote work, trip consolidation, and no-idling.",
    evidenceIds: ["EVID-WHO-2024", "EVID-NCDC-2021"],
    category: "mobility",
    defaultEffort: "medium",
    defaultCost: "free",
    defaultImpactType: "vehicle_km_avoided",
  },
  R12: {
    id: "R12",
    shortTitle: "Prevent leaf, waste, and plastic burning; use civic disposal channels",
    guidance:
      "Avoid burning dry garden leaves, packaging, or household trash; bag or compost leaves and report recurring open burning through your municipal grievance channel.",
    conditions: "Applicable across households and neighbourhood groups.",
    evidenceIds: ["EVID-NCDC-2021"],
    category: "community",
    defaultEffort: "low",
    defaultCost: "free",
    defaultImpactType: "community_participation",
  },
};

export const ALL_RECOMMENDATION_IDS = Object.keys(
  RECOMMENDATION_LIBRARY
) as RecommendationId[];

export function isValidRecommendationId(id: string): id is RecommendationId {
  return Object.prototype.hasOwnProperty.call(RECOMMENDATION_LIBRARY, id);
}

export interface IndoorChecklistTemplate {
  id: string;
  recommendationId: RecommendationId;
  tier: "source_control" | "ventilation" | "filtration";
  title: string;
  detail: string;
  cost: "free" | "low" | "optional_purchase";
  evidenceId: "EVID-NCDC-2021" | "EVID-NCDC-2025" | "EVID-EPA-IAQ-CLEANERS" | "EVID-EPA-IAQ-OZONE" | "EVID-WHO-2024";
}

export const INDOOR_CHECKLIST_TEMPLATES: IndoorChecklistTemplate[] = [
  {
    id: "indoor-no-incense-coils",
    recommendationId: "R04",
    tier: "source_control",
    title: "Skip incense, dhoop, mosquito coils, and indoor candles today",
    detail:
      "Use plug-in electric vaporisers/nets instead of smouldering coils, and pause incense during stagnant winter smog episodes.",
    cost: "free",
    evidenceId: "EVID-NCDC-2021",
  },
  {
    id: "indoor-damp-mop",
    recommendationId: "R07",
    tier: "source_control",
    title: "Damp mop floors & wipe window sills instead of dry sweeping",
    detail:
      "Dry jhadu sweeping resuspends fine dust; a wrung damp mop traps settled particles.",
    cost: "free",
    evidenceId: "EVID-NCDC-2021",
  },
  {
    id: "indoor-cooking-separation",
    recommendationId: "R05",
    tier: "source_control",
    title: "Keep children & older adults out of the kitchen during high-heat frying",
    detail:
      "Close the kitchen door towards bedrooms when preparing tadka or deep frying.",
    cost: "free",
    evidenceId: "EVID-NCDC-2025",
  },
  {
    id: "indoor-kitchen-exhaust",
    recommendationId: "R06",
    tier: "ventilation",
    title: "Run outdoor-venting chimney/exhaust fan for cooking + 15 min after",
    detail:
      "Always exhaust combustion gases and cooking smoke safely outdoors—never seal a gas kitchen completely airtight.",
    cost: "free",
    evidenceId: "EVID-NCDC-2025",
  },
  {
    id: "indoor-timed-ventilation",
    recommendationId: "R08",
    tier: "ventilation",
    title: "Air out rooms only during today’s lower-trend outdoor window",
    detail:
      "Check Today’s hourly forecast curve before opening exterior windows, and seal draughts during morning/evening smog peaks.",
    cost: "free",
    evidenceId: "EVID-WHO-2024",
  },
  {
    id: "indoor-no-waste-burning",
    recommendationId: "R12",
    tier: "source_control",
    title: "Ensure dry leaves and garden waste are bagged, not burned",
    detail:
      "Remind building staff or neighbours to hand dry leaves to municipal collection or compost.",
    cost: "free",
    evidenceId: "EVID-NCDC-2021",
  },
  {
    id: "indoor-ozone-check",
    recommendationId: "R10",
    tier: "filtration",
    title: "Verify any air cleaner has ioniser/ozone mode switched OFF",
    detail:
      "Ozone generators and unverified ionisers can generate lung-irritating ozone indoors.",
    cost: "free",
    evidenceId: "EVID-EPA-IAQ-OZONE",
  },
  {
    id: "indoor-hepa-maintenance",
    recommendationId: "R09",
    tier: "filtration",
    title: "Vacuum pre-filter mesh & check bedroom HEPA purifier CADR fit",
    detail:
      "If using a portable HEPA purifier, keep bedroom doors closed while running and verify CADR matches room floor area.",
    cost: "optional_purchase",
    evidenceId: "EVID-EPA-IAQ-CLEANERS",
  },
];

export const DEMO_COMMUNITY_CHALLENGES: CommunityChallenge[] = [
  {
    id: "comm-no-idling-school-gate",
    title: "No-Idling School Gate & Drop-Off Week",
    summary:
      "Turn off car, auto, or two-wheeler engines whenever waiting more than 30 seconds at school gates, apartment pickups, or traffic signals.",
    steps: [
      "Switch off ignition during school pick-up queues.",
      "Share a polite reminder with your carpool or parent WhatsApp group.",
      "Log each zero-idling school/errand run here.",
    ],
    recommendationId: "R11",
    cadenceLabel: "Daily school & errand routine",
    demoParticipantCount: 42,
    isDemoData: true,
    demoNote: "Seeded demo benchmark (42 illustrative neighbourhood logs) — not live user counts.",
  },
  {
    id: "comm-zero-leaf-burning",
    title: "Zero Leaf & Waste Burning Block Watch",
    summary:
      "Keep apartment courtyards, parks, and street corners free of smouldering leaf or plastic fires by coordinating green-waste pickup with RWA staff.",
    steps: [
      "Coordinate with building/RWA caretakers to bag dry leaves instead of burning.",
      "Keep municipal civic complaint numbers handy for recurring evening fires.",
      "Log each verified burn-free day or intervention.",
    ],
    recommendationId: "R12",
    cadenceLabel: "Weekly RWA & street action",
    demoParticipantCount: 28,
    isDemoData: true,
    demoNote: "Seeded demo benchmark (28 illustrative neighbourhood logs) — not live user counts.",
  },
  {
    id: "comm-shared-commute-tuesday",
    title: "Shared Commute & Consolidated Errands",
    summary:
      "Combine market, pharmacy, and school-zone errands into a single trip or carpool with neighbours to cut solo vehicle kilometres.",
    steps: [
      "Bundle two or more short errands into one scheduled trip.",
      "Coordinate a shared carpool or enclosed metro/bus commute when practical.",
      "Enter only the vehicle kilometres you genuinely replaced.",
    ],
    recommendationId: "R11",
    cadenceLabel: "2+ days per week",
    demoParticipantCount: 35,
    isDemoData: true,
    demoNote: "Seeded demo benchmark (35 illustrative neighbourhood logs) — not live user counts.",
  },
  {
    id: "comm-smoke-free-evenings",
    title: "Smoke-Free Indoor Evenings",
    summary:
      "Keep evenings free of mosquito coils, incense smoke, and unvented kitchen fumes when winter temperature inversions trap outdoor smog.",
    steps: [
      "Switch from coils/incense to mechanical nets or electric liquid vaporisers.",
      "Run kitchen outdoor exhaust while preparing dinner.",
      "Log your household’s smoke-free evening.",
    ],
    recommendationId: "R04",
    cadenceLabel: "Winter smog evening habit",
    demoParticipantCount: 51,
    isDemoData: true,
    demoNote: "Seeded demo benchmark (51 illustrative neighbourhood logs) — not live user counts.",
  },
];
