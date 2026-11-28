import type { EvidenceId, EvidenceSource } from "@/types/recommendations";

export const EVIDENCE_LIBRARY: Record<EvidenceId, EvidenceSource> = {
  "EVID-WHO-2024": {
    id: "EVID-WHO-2024",
    shortLabel: "WHO Personal Interventions (2024)",
    title: "Air pollution: personal interventions and risk communication",
    organisation: "World Health Organization (WHO)",
    year: "2024",
    url: "https://www.who.int/news-room/questions-and-answers/item/air-pollution-personal-interventions-and-risk-communication",
    summary:
      "Timing, location, and exertion affect personal exposure; reducing outdoor strenuous activity during high pollution helps, while staying indoors only helps when indoor smoke sources are controlled.",
  },
  "EVID-WHO-AQG-2021": {
    id: "EVID-WHO-AQG-2021",
    shortLabel: "WHO Air Quality Guidelines (2021)",
    title: "WHO Global Air Quality Guidelines (annual and 24-hour averaging periods)",
    organisation: "World Health Organization (WHO)",
    year: "2021",
    url: "https://www.who.int/teams/environment-climate-change-and-health/air-quality-and-health/health-impacts/types-of-pollutants",
    summary:
      "Provides long-term (annual) and 24-hour guideline values (e.g., PM2.5 5 µg/m³ annual, 15 µg/m³ 24h); these averaging periods must not be compared directly to single hourly model values as instant thresholds.",
  },
  "EVID-EPA-IAQ-CLEANERS": {
    id: "EVID-EPA-IAQ-CLEANERS",
    shortLabel: "EPA Guide to Home Air Cleaners",
    title: "Guide to Air Cleaners in the Home",
    organisation: "U.S. Environmental Protection Agency (EPA)",
    year: "2024",
    url: "https://www.epa.gov/indoor-air-quality-iaq/guide-air-cleaners-home",
    summary:
      "Prioritise source control and ventilation first; when using a portable air cleaner as a supplement, match CADR to room size and replace filters on schedule.",
  },
  "EVID-EPA-IAQ-OZONE": {
    id: "EVID-EPA-IAQ-OZONE",
    shortLabel: "EPA Ozone & Electronic Air Cleaners Guidance",
    title: "Air cleaners, ozone generators, and respiratory protection guidance",
    organisation: "U.S. Environmental Protection Agency (EPA)",
    year: "2024",
    url: "https://www.epa.gov/indoor-air-quality-iaq/air-cleaners-hvac-filters-and-respiratory-viruses",
    summary:
      "Do not use ozone generators in occupied rooms; exercise caution with ionising/electronic cleaners that may emit ozone.",
  },
  "EVID-NCDC-2021": {
    id: "EVID-NCDC-2021",
    shortLabel: "NCDC / MoHFW Public Health Advisory",
    title: "Public Health Advisory on Air Pollution and Health (Revised)",
    organisation: "National Centre for Disease Control (MoHFW, India)",
    year: "2021",
    url: "https://ncdc.mohfw.gov.in/wp-content/uploads/2024/05/2-Public-Health-Advisory-on-Air-Pollution-and-Health-2021-Revised.pdf",
    summary:
      "Advises reducing indoor smoke (solid fuels, incense, mosquito coils, tobacco, waste burning), damp mopping instead of dry sweeping, and protecting vulnerable groups.",
  },
  "EVID-NCDC-2025": {
    id: "EVID-NCDC-2025",
    shortLabel: "NCDC / MoHFW Household Advisory Annexure",
    title: "Household Air-Pollution Advisory Annexure (Nov 2025)",
    organisation: "National Centre for Disease Control (MoHFW, India)",
    year: "2025",
    url: "https://ncdc.mohfw.gov.in/wp-content/uploads/2025/11/Ministrys-DO-dated-01.11.2025.pdf",
    summary:
      "Recommends cleaner cooking fuels where feasible, keeping children and older adults away from cooking smoke, and adjusting ventilation to actual outdoor air conditions.",
  },
  "EVID-CPCB-NAQI": {
    id: "EVID-CPCB-NAQI",
    shortLabel: "CPCB National AQI Framework",
    title: "About National Air Quality Index (India)",
    organisation: "Central Pollution Control Board (CPCB)",
    year: "2014",
    url: "https://cpcbccr.com/ccr_docs/About_AQI.pdf",
    summary:
      "Defines India’s six National AQI categories (Good 0–50 through Severe 401–500) using validated sub-index calculations and multi-hour averaging periods.",
  },
  "EVID-OPEN-METEO-CAMS": {
    id: "EVID-OPEN-METEO-CAMS",
    shortLabel: "Open-Meteo / Copernicus CAMS",
    title: "Open-Meteo Air Quality API Documentation",
    organisation: "Open-Meteo & Copernicus Atmosphere Monitoring Service (CAMS)",
    year: "2026",
    url: "https://open-meteo.com/en/docs/air-quality-api",
    summary:
      "Provides global (~45 km, 3-hourly) and European (~11 km, hourly) modelled atmospheric forecasts useful for relative time-of-day trend planning, not local reference monitoring.",
  },
};

export const ALL_EVIDENCE_IDS = Object.keys(EVIDENCE_LIBRARY) as EvidenceId[];

export function isValidEvidenceId(id: string): id is EvidenceId {
  return Object.prototype.hasOwnProperty.call(EVIDENCE_LIBRARY, id);
}
