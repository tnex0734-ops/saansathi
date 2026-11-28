"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { AirContextBundle, DemoScenarioId } from "@/types/air-quality";
import type { ChatTurn } from "@/types/assistant";
import type { HouseholdLocation, HouseholdProfile } from "@/types/household";
import type { ImpactSummary, LoggedActionEntry } from "@/types/impact";
import type { DeterministicPlanResult, ImpactType, RecommendationId } from "@/types/recommendations";
import { computeImpactSummary, sanitizeVehicleKm } from "@/lib/recommendations/impact";
import { generateDeterministicPlan } from "@/lib/recommendations/rules";
import {
  DEFAULT_HOUSEHOLD_PROFILE,
  loadActionLogs,
  loadChatHistory,
  loadHouseholdProfile,
  loadScenarioPreference,
  resetAllLocalData,
  saveActionLogs,
  saveChatHistory,
  saveHouseholdProfile,
  saveScenarioPreference,
} from "@/lib/storage/local-store";
import { getStrings, type UIStrings } from "@/lib/i18n/strings";

interface ToastMessage {
  id: number;
  text: string;
}

interface SaansathiContextValue {
  hydrated: boolean;
  profile: HouseholdProfile;
  strings: UIStrings;
  scenario: DemoScenarioId;
  airContext: AirContextBundle | null;
  airLoading: boolean;
  airError: string | null;
  deterministicPlan: DeterministicPlanResult | null;
  actionLogs: LoggedActionEntry[];
  impactSummary: ImpactSummary;
  chatHistory: ChatTurn[];
  toast: ToastMessage | null;
  locationModalOpen: boolean;
  setLocationModalOpen: (open: boolean) => void;
  updateProfile: (updater: (prev: HouseholdProfile) => HouseholdProfile, toastMsg?: string) => void;
  selectLocation: (loc: HouseholdLocation, markSetupIfComplete?: boolean) => void;
  setScenario: (scenario: DemoScenarioId) => void;
  refreshAirContext: () => Promise<void>;
  logCompletedAction: (input: {
    recommendationId: RecommendationId;
    title: string;
    impactType: ImpactType;
    timeWindow?: string;
    vehicleKmAvoided?: number;
    outdoorBlockRescheduled?: boolean;
    indoorSourceAction?: boolean;
    communityChallengeId?: string;
    notes?: string;
  }) => void;
  updateLoggedAction: (id: string, patch: { vehicleKmAvoided?: number; notes?: string }) => void;
  deleteLoggedAction: (id: string) => void;
  appendChatTurns: (turns: ChatTurn[]) => void;
  clearChat: () => void;
  resetEverything: () => void;
  notify: (text: string) => void;
}

const SaansathiContext = createContext<SaansathiContextValue | null>(null);

function isAirContextBundlePayload(raw: unknown): raw is AirContextBundle {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.locationLabel === "string" &&
    typeof obj.latitude === "number" &&
    typeof obj.longitude === "number" &&
    typeof obj.timezone === "string" &&
    typeof obj.isDemo === "boolean" &&
    obj.officialAqi !== null &&
    typeof obj.officialAqi === "object" &&
    Array.isArray(obj.stationObservations) &&
    Array.isArray(obj.modelCurrentReadings) &&
    Array.isArray(obj.hourlyForecast)
  );
}

export function SaansathiProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [profile, setProfile] = useState<HouseholdProfile>(DEFAULT_HOUSEHOLD_PROFILE);
  const [actionLogs, setActionLogs] = useState<LoggedActionEntry[]>([]);
  const [chatHistory, setChatHistory] = useState<ChatTurn[]>([]);
  const [scenario, setScenarioState] = useState<DemoScenarioId>("live");

  const [airContext, setAirContext] = useState<AirContextBundle | null>(null);
  const [airLoading, setAirLoading] = useState(false);
  const [airError, setAirError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [locationModalOpen, setLocationModalOpen] = useState(false);

  const airRequestSeqRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const notify = useCallback((text: string) => {
    setToast({ id: Date.now(), text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      setProfile(loadHouseholdProfile());
      setActionLogs(loadActionLogs());
      setChatHistory(loadChatHistory());
      setScenarioState(loadScenarioPreference());
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated || typeof document === "undefined") return;
    document.documentElement.lang = profile.language;
  }, [hydrated, profile.language]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const fetchAir = useCallback(
    async (loc: HouseholdLocation | null, activeScenario: DemoScenarioId): Promise<boolean> => {
      await Promise.resolve();
      abortControllerRef.current?.abort();

      const requestId = ++airRequestSeqRef.current;

      if (!loc && activeScenario === "live") {
        abortControllerRef.current = null;
        setAirContext(null);
        setAirError(null);
        setAirLoading(false);
        return false;
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      const lat = loc?.latitude ?? 28.65195;
      const lon = loc?.longitude ?? 77.23149;
      const label = loc?.label ?? "Delhi, NCT of Delhi, India";
      const tz = loc?.timezone ?? "Asia/Kolkata";

      setAirLoading(true);
      setAirError(null);

      try {
        const qs = new URLSearchParams({
          lat: String(lat),
          lon: String(lon),
          label,
          tz,
          demo: activeScenario,
        });
        const res = await fetch(`/api/air-quality?${qs.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`Air-quality service returned status ${res.status}`);
        }
        const data: unknown = await res.json();
        if (controller.signal.aborted || requestId !== airRequestSeqRef.current) {
          return false;
        }
        if (!isAirContextBundlePayload(data)) {
          throw new Error("Received invalid air-quality payload from server.");
        }
        setAirContext(data);
        return true;
      } catch (err) {
        if (
          controller.signal.aborted ||
          requestId !== airRequestSeqRef.current ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return false;
        }
        const msg =
          err instanceof Error
            ? err.message
            : "Unable to reach air-quality endpoint.";
        setAirError(msg);
        return false;
      } finally {
        if (requestId === airRequestSeqRef.current) {
          setAirLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!hydrated) return;
    let active = true;
    const run = async () => {
      await Promise.resolve();
      if (!active) return;
      await fetchAir(profile.location, scenario);
    };
    void run();
    return () => {
      active = false;
      abortControllerRef.current?.abort();
    };
  }, [hydrated, profile.location, scenario, fetchAir]);

  const updateProfile = useCallback(
    (updater: (prev: HouseholdProfile) => HouseholdProfile, toastMsg?: string) => {
      setProfile((prev) => {
        const next = { ...updater(prev), updatedAt: new Date().toISOString() };
        saveHouseholdProfile(next);
        return next;
      });
      if (toastMsg) notify(toastMsg);
    },
    [notify]
  );

  const selectLocation = useCallback(
    (loc: HouseholdLocation, keepSetupFlag = true) => {
      updateProfile(
        (prev) => ({
          ...prev,
          location: loc,
          setupCompleted: keepSetupFlag ? prev.setupCompleted : prev.setupCompleted,
        }),
        `Location updated to ${loc.label}`
      );
      setLocationModalOpen(false);
    },
    [updateProfile]
  );

  const setScenario = useCallback(
    (nextScenario: DemoScenarioId) => {
      setScenarioState(nextScenario);
      saveScenarioPreference(nextScenario);
      notify(
        nextScenario === "live"
          ? "Switched to live air-quality sources"
          : "Demo scenario active — DEMO DATA — NOT LIVE"
      );
    },
    [notify]
  );

  const refreshAirContext = useCallback(async () => {
    const succeeded = await fetchAir(profile.location, scenario);
    if (succeeded) {
      notify("Air context refreshed");
    }
  }, [fetchAir, profile.location, scenario, notify]);

  const logCompletedAction = useCallback(
    (input: {
      recommendationId: RecommendationId;
      title: string;
      impactType: ImpactType;
      timeWindow?: string;
      vehicleKmAvoided?: number;
      outdoorBlockRescheduled?: boolean;
      indoorSourceAction?: boolean;
      communityChallengeId?: string;
      notes?: string;
    }) => {
      const entry: LoggedActionEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        recommendationId: input.recommendationId,
        title: input.title,
        impactType: input.impactType,
        timeWindow: input.timeWindow,
        vehicleKmAvoided: sanitizeVehicleKm(input.vehicleKmAvoided ?? 0),
        outdoorBlockRescheduled:
          input.outdoorBlockRescheduled ?? input.impactType === "exposure_opportunity",
        indoorSourceAction:
          input.indoorSourceAction ?? input.impactType === "indoor_source_control",
        communityChallengeId: input.communityChallengeId,
        notes: input.notes?.trim() || undefined,
        completedAt: new Date().toISOString(),
      };

      setActionLogs((prev) => {
        const next = [entry, ...prev];
        saveActionLogs(next);
        return next;
      });
      notify(`Logged: ${input.title}`);
    },
    [notify]
  );

  const updateLoggedAction = useCallback(
    (id: string, patch: { vehicleKmAvoided?: number; notes?: string }) => {
      setActionLogs((prev) => {
        const next = prev.map((item) =>
          item.id === id
            ? {
                ...item,
                vehicleKmAvoided:
                  patch.vehicleKmAvoided !== undefined
                    ? sanitizeVehicleKm(patch.vehicleKmAvoided)
                    : item.vehicleKmAvoided,
                notes: patch.notes !== undefined ? patch.notes.trim() || undefined : item.notes,
              }
            : item
        );
        saveActionLogs(next);
        return next;
      });
      notify("Updated action entry");
    },
    [notify]
  );

  const deleteLoggedAction = useCallback(
    (id: string) => {
      setActionLogs((prev) => {
        const next = prev.filter((item) => item.id !== id);
        saveActionLogs(next);
        return next;
      });
      notify("Removed action from log");
    },
    [notify]
  );

  const appendChatTurns = useCallback((turns: ChatTurn[]) => {
    setChatHistory((prev) => {
      const next = [...prev, ...turns].slice(-20);
      saveChatHistory(next);
      return next;
    });
  }, []);

  const clearChat = useCallback(() => {
    setChatHistory([]);
    saveChatHistory([]);
    notify("Conversation cleared");
  }, [notify]);

  const resetEverything = useCallback(() => {
    abortControllerRef.current?.abort();
    airRequestSeqRef.current += 1;
    resetAllLocalData();
    setProfile(DEFAULT_HOUSEHOLD_PROFILE);
    setActionLogs([]);
    setChatHistory([]);
    setScenarioState("live");
    setAirContext(null);
    setAirError(null);
    setAirLoading(false);
    notify("All local Saansathi data deleted");
  }, [notify]);

  const deterministicPlan = useMemo(() => {
    if (!airContext) return null;
    return generateDeterministicPlan(airContext, profile);
  }, [airContext, profile]);

  const impactSummary = useMemo(
    () => computeImpactSummary(actionLogs),
    [actionLogs]
  );

  const strings = useMemo(() => getStrings(profile.language), [profile.language]);

  const value: SaansathiContextValue = useMemo(
    () => ({
      hydrated,
      profile,
      strings,
      scenario,
      airContext,
      airLoading,
      airError,
      deterministicPlan,
      actionLogs,
      impactSummary,
      chatHistory,
      toast,
      locationModalOpen,
      setLocationModalOpen,
      updateProfile,
      selectLocation,
      setScenario,
      refreshAirContext,
      logCompletedAction,
      updateLoggedAction,
      deleteLoggedAction,
      appendChatTurns,
      clearChat,
      resetEverything,
      notify,
    }),
    [
      hydrated,
      profile,
      strings,
      scenario,
      airContext,
      airLoading,
      airError,
      deterministicPlan,
      actionLogs,
      impactSummary,
      chatHistory,
      toast,
      locationModalOpen,
      updateProfile,
      selectLocation,
      setScenario,
      refreshAirContext,
      logCompletedAction,
      updateLoggedAction,
      deleteLoggedAction,
      appendChatTurns,
      clearChat,
      resetEverything,
      notify,
    ]
  );

  return (
    <SaansathiContext.Provider value={value}>
      {children}
    </SaansathiContext.Provider>
  );
}

export function useSaansathi(): SaansathiContextValue {
  const ctx = useContext(SaansathiContext);
  if (!ctx) {
    throw new Error("useSaansathi must be used within SaansathiProvider");
  }
  return ctx;
}
