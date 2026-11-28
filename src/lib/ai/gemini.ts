import { GoogleGenAI } from "@google/genai";
import type { AirContextBundle } from "@/types/air-quality";
import type { AssistantApiResult, AssistantPlanResponse } from "@/types/assistant";
import type { MinimalHouseholdContext } from "@/types/household";
import type { DeterministicPlanResult, RecommendationId } from "@/types/recommendations";
import { RECOMMENDATION_LIBRARY } from "@/lib/recommendations/library";
import {
  SAANSATHI_SYSTEM_INSTRUCTION,
  buildAssistantInput,
  detectSevereSymptomEscalation,
  sanitizeUserQuestion,
} from "./prompts";
import {
  ASSISTANT_RESPONSE_JSON_SCHEMA,
  validateAndFilterAssistantOutput,
} from "./schemas";

export interface GeminiInteractionsClient {
  createInteraction(params: {
    model: string;
    input: string;
    systemInstruction: string;
    thinkingLevel?: "low" | "medium" | "high";
  }): Promise<{ outputText: string | null }>;
}

function createDefaultGeminiClient(apiKey: string): GeminiInteractionsClient {
  const ai = new GoogleGenAI({ apiKey });
  return {
    async createInteraction({ model, input, systemInstruction, thinkingLevel }) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 16000);
      try {
        const isGemini4 = model.startsWith("gemini-4-");
        const interaction = await ai.interactions.create(
          {
            model,
            input,
            system_instruction: systemInstruction,
            store: false,
            ...(isGemini4 && thinkingLevel
              ? { generation_config: { thinking_level: thinkingLevel } }
              : {}),
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: ASSISTANT_RESPONSE_JSON_SCHEMA as unknown as Record<string, unknown>,
            },
          },
          { signal: controller.signal }
        );
        return { outputText: interaction.output_text ?? null };
      } finally {
        clearTimeout(timeout);
      }
    },
  };
}

export function buildDeterministicAssistantResponse(params: {
  mode: "daily_plan" | "chat";
  question?: string;
  air: AirContextBundle;
  household: MinimalHouseholdContext;
  deterministicPlan: DeterministicPlanResult;
  medicalNotice?: string;
}): AssistantPlanResponse {
  const q = (params.question ?? "").toLowerCase();
  const isHindi = params.household.language === "hi";
  const plan = params.deterministicPlan;

  const dataCaveat = params.air.isDemo
    ? `${params.air.demoLabel ?? "DEMO DATA — NOT LIVE"} — simulated values for demonstration only.`
    : params.air.officialAqi.status === "unavailable"
      ? "Official CPCB AQI is unavailable here. Modelled Open-Meteo/CAMS trends and any raw station readings are relative planning context, not verified safe thresholds."
      : null;

  if (params.medicalNotice) {
    return {
      summary: isHindi
        ? "गंभीर या बढ़ते साँस के लक्षणों के लिए कृपया इस ऐप पर निर्भर न रहें—तुरंत डॉक्टर या आपातकालीन चिकित्सा सहायता लें।"
        : "For severe or worsening breathing symptoms, please seek urgent medical evaluation immediately rather than relying on home air tips alone.",
      dataCaveat,
      actions: plan.actions
        .filter((a) => a.recommendationId === "R04" || a.recommendationId === "R02")
        .slice(0, 2)
        .map((a) => ({
          recommendationId: a.recommendationId,
          title: a.title,
          timeWindow: a.timeWindow,
          whyForThisFamily: a.whyForThisFamily,
          steps: a.steps.slice(0, 3),
          effort: a.effort,
          cost: a.cost,
          impactType: a.impactType,
          impactExplanation: a.impactExplanation,
          evidenceIds: a.evidenceIds,
        })),
      nextStep: isHindi
        ? "तुरंत नज़दीकी डॉक्टर या आपातकालीन सेवा से संपर्क करें और धुएँ से दूर शांत कमरे में रहें।"
        : "Seek urgent clinical care immediately and move the person to a smoke-free indoor space.",
      followUpQuestion: null,
    };
  }

  let selected = plan.actions;

  if (params.mode === "chat" && q) {
    if (/(cook|window|ventilat|kitchen|smoke|tadka|khidki|rasoi)/.test(q)) {
      selected = plan.actions.filter((a) =>
        (["R06", "R08", "R05", "R04"] as RecommendationId[]).includes(a.recommendationId)
      );
      return {
        summary: isHindi
          ? `खाना बनाते समय धुआँ बाहर निकालना ज़रूरी है: किचन चिमनी/एग्जॉस्ट चलाएँ या किचन की खिड़की थोड़ी खोलें और अंदर का दरवाज़ा बंद रखें। ${plan.bestVentilationWindow.windowLabel} पर कम प्रदूषण वाले समय में कमरे की हवा बदलें।`
          : `Always exhaust cooking smoke safely outdoors—run your kitchen exhaust or crack a kitchen window with the inner door shut rather than sealing a gas kitchen. For general room airing, look at ${plan.bestVentilationWindow.windowLabel}.`,
        dataCaveat,
        actions: selected.slice(0, 3).map((a) => ({
          recommendationId: a.recommendationId,
          title: a.title,
          timeWindow: a.timeWindow,
          whyForThisFamily: a.whyForThisFamily,
          steps: a.steps.slice(0, 3),
          effort: a.effort,
          cost: a.cost,
          impactType: a.impactType,
          impactExplanation: a.impactExplanation,
          evidenceIds: a.evidenceIds,
        })),
        nextStep: "Run outdoor kitchen exhaust for 15 minutes after cooking and keep inner living-room doors closed.",
        followUpQuestion: "Do you use an outdoor-venting chimney, exhaust fan, or window-only ventilation?",
      };
    }

    if (/(walk|cycl|run|jog|exercise|sport|school|commute|travel|metro|bike|scoot)/.test(q)) {
      selected = plan.actions.filter((a) =>
        (["R01", "R02", "R11", "R03"] as RecommendationId[]).includes(a.recommendationId)
      );
      const cannotVerify = plan.safetyPosture === "unverified_conditions";
      const isBlocked =
        plan.safetyPosture === "severe_advisory" ||
        plan.safetyPosture === "high_pollution_caution" ||
        cannotVerify;

      return {
        summary: isBlocked
          ? cannotVerify
            ? "I cannot verify current air conditions as safe because official CPCB AQI or fresh readings are missing. Check your local official bulletin before walking, cycling, or outdoor sport, and prefer enclosed transit or indoor movement."
            : `${plan.safetyHeadline}: outdoor strenuous exercise and active commuting are not advised right now. Choose enclosed transit, carpooling, or indoor movement instead.`
          : `${plan.safetyHeadline}. Official CPCB AQI is unavailable, so avoid treating modelled trends as safe—check local bulletins for sports and prefer enclosed or consolidated trips during peak traffic.`,
        dataCaveat,
        actions: selected.slice(0, 3).map((a) => ({
          recommendationId: a.recommendationId,
          title: a.title,
          timeWindow: a.timeWindow,
          whyForThisFamily: a.whyForThisFamily,
          steps: a.steps.slice(0, 3),
          effort: a.effort,
          cost: a.cost,
          impactType: a.impactType,
          impactExplanation: a.impactExplanation,
          evidenceIds: a.evidenceIds,
        })),
        nextStep: "Verify your local CPCB / SPCB advisory and switch high-exertion outdoor plans indoors if pollution is high.",
        followUpQuestion: "Would you like indoor activity ideas or help planning a shared commute?",
      };
    }

    if (/(purifier|hepa|ozone|ionis|plant|money|free|cheap|cost)/.test(q)) {
      const purifierRec = RECOMMENDATION_LIBRARY.R09;
      const ozoneRec = RECOMMENDATION_LIBRARY.R10;
      return {
        summary:
          "Start with free source control (skipping incense/coils, damp mopping, venting cooking smoke) before buying devices. Plants do not effectively clean room air; if buying a purifier, pick true HEPA sized to room CADR and avoid ozone generators or ozone-emitting ionisers.",
        dataCaveat,
        actions: [
          ...plan.actions.filter((a) => a.recommendationId === "R04").slice(0, 1).map((a) => ({
            recommendationId: a.recommendationId,
            title: a.title,
            timeWindow: a.timeWindow,
            whyForThisFamily: a.whyForThisFamily,
            steps: a.steps.slice(0, 3),
            effort: a.effort,
            cost: a.cost,
            impactType: a.impactType,
            impactExplanation: a.impactExplanation,
            evidenceIds: a.evidenceIds,
          })),
          {
            recommendationId: "R10",
            title: ozoneRec.shortTitle,
            timeWindow: "Anytime indoors",
            whyForThisFamily: "Ozone irritates lungs; switching off unverified ionisers keeps indoor air safer at zero cost.",
            steps: [
              "Avoid ozone generators in occupied spaces.",
              "Check purifier manuals and keep any ioniser/plasma switch turned OFF.",
            ],
            effort: "low",
            cost: "free",
            impactType: "indoor_source_control",
            impactExplanation: "Counts as 1 indoor safety check completed.",
            evidenceIds: ozoneRec.evidenceIds,
          },
          ...(plan.allowedRecommendationIds.includes("R09")
            ? [
                {
                  recommendationId: "R09" as const,
                  title: purifierRec.shortTitle,
                  timeWindow: "Bedroom / main room",
                  whyForThisFamily: "Supplemental HEPA filtration works best with doors closed and CADR matched to room size.",
                  steps: [
                    "Match CADR to your bedroom floor area rather than running a tiny unit in an open hall.",
                    "Vacuum pre-filters weekly and replace HEPA filters on schedule.",
                  ],
                  effort: "medium" as const,
                  cost: "optional_purchase" as const,
                  impactType: "routine_completed" as const,
                  impactExplanation: "Counts as 1 routine completed (does not promise % exposure drop).",
                  evidenceIds: purifierRec.evidenceIds,
                },
              ]
            : []),
        ],
        nextStep: "Complete the free Home Air source-control checklist before evaluating any purifier purchase.",
        followUpQuestion: "Would you like help checking which room to prioritise first?",
      };
    }
  }

  return {
    summary: isHindi
      ? `${plan.safetyHeadline}। आज के लिए मुख्य कदम: घर के भीतर धुआँ रोकें, खाना पकाते समय एग्जॉस्ट चलाएँ, और बाहर के सक्रिय व्यायाम से पहले आधिकारिक AQI जाँचें।`
      : `${plan.safetyHeadline}. ${plan.safetySummary}`,
    dataCaveat,
    actions: selected.slice(0, 4).map((a) => ({
      recommendationId: a.recommendationId,
      title: a.title,
      timeWindow: a.timeWindow,
      whyForThisFamily: a.whyForThisFamily,
      steps: a.steps.slice(0, 3),
      effort: a.effort,
      cost: a.cost,
      impactType: a.impactType,
      impactExplanation: a.impactExplanation,
      evidenceIds: a.evidenceIds,
    })),
    nextStep:
      plan.actions[0]?.steps[0] ??
      "Check your local official CPCB advisory and start with indoor source control.",
    followUpQuestion:
      params.mode === "daily_plan"
        ? "Ask about cooking ventilation, school commute options, or low-cost indoor checks."
        : null,
  };
}

export async function runSaansathiAssistant(
  params: {
    mode: "daily_plan" | "chat";
    question?: string;
    air: AirContextBundle;
    household: MinimalHouseholdContext;
    deterministicPlan: DeterministicPlanResult;
  },
  options?: {
    apiKey?: string;
    primaryModel?: string;
    fallbackModel?: string;
    client?: GeminiInteractionsClient;
  }
): Promise<AssistantApiResult> {
  const generatedAt = new Date().toISOString();
  const sanitizedQuestion = params.question ? sanitizeUserQuestion(params.question) : undefined;
  const medicalNotice = detectSevereSymptomEscalation(sanitizedQuestion);

  const apiKey = (options?.apiKey ?? process.env.GEMINI_API_KEY ?? "").trim();
  const primaryModel =
    (options?.primaryModel ?? process.env.GEMINI_MODEL ?? "gemini-4-hydrogen").trim() ||
    "gemini-4-hydrogen";
  const fallbackModel =
    (options?.fallbackModel ?? process.env.GEMINI_FALLBACK_MODEL ?? "gemini-3.8-flash").trim() ||
    "gemini-3.8-flash";

  const deterministicFallback = (reason: string): AssistantApiResult => ({
    source: "deterministic_fallback",
    fallbackReason: reason,
    medicalEscalationNotice: medicalNotice,
    response: buildDeterministicAssistantResponse({
      ...params,
      question: sanitizedQuestion,
      medicalNotice,
    }),
    generatedAt,
  });

  if (!apiKey && !options?.client) {
    return deterministicFallback(
      "GEMINI_API_KEY is not configured on the server; showing rule-based Quick guidance."
    );
  }

  const client = options?.client ?? createDefaultGeminiClient(apiKey);
  const promptInput = buildAssistantInput({
    mode: params.mode,
    question: sanitizedQuestion,
    air: params.air,
    household: params.household,
    deterministicPlan: params.deterministicPlan,
  });

  const attemptModel = async (
    modelName: string,
    thinkingLevel: "low" | "medium"
  ): Promise<AssistantApiResult | null> => {
    try {
      const first = await client.createInteraction({
        model: modelName,
        input: promptInput,
        systemInstruction: SAANSATHI_SYSTEM_INSTRUCTION,
        thinkingLevel,
      });

      if (first.outputText) {
        const firstCheck = validateAndFilterAssistantOutput({
          rawText: first.outputText,
          allowedRecommendationIds: params.deterministicPlan.allowedRecommendationIds,
          safetyPosture: params.deterministicPlan.safetyPosture,
          officialAqiAvailable: params.air.officialAqi.status === "available",
        });
        if (firstCheck.ok && firstCheck.data) {
          return {
            source: "gemini",
            modelUsed: modelName,
            medicalEscalationNotice: medicalNotice,
            response: firstCheck.data,
            generatedAt,
          };
        }

        // Single repair attempt with explicit error feedback
        const repairPrompt = `${promptInput}\n\nREPAIR INSTRUCTION: Your previous JSON failed server validation (${firstCheck.reasons.join("; ")}). Return ONLY valid JSON matching the exact schema, using ONLY recommendationIds in allowedRecommendationCatalog, and strictly obeying all safety restrictions.`;
        const repaired = await client.createInteraction({
          model: modelName,
          input: repairPrompt,
          systemInstruction: SAANSATHI_SYSTEM_INSTRUCTION,
          thinkingLevel: "low",
        });

        if (repaired.outputText) {
          const secondCheck = validateAndFilterAssistantOutput({
            rawText: repaired.outputText,
            allowedRecommendationIds: params.deterministicPlan.allowedRecommendationIds,
            safetyPosture: params.deterministicPlan.safetyPosture,
            officialAqiAvailable: params.air.officialAqi.status === "available",
          });
          if (secondCheck.ok && secondCheck.data) {
            return {
              source: "gemini",
              modelUsed: modelName,
              medicalEscalationNotice: medicalNotice,
              response: secondCheck.data,
              generatedAt,
            };
          }
        }
      }
      return null;
    } catch {
      return null;
    }
  };

  const primaryOutcome = await attemptModel(primaryModel, "medium");
  if (primaryOutcome) return primaryOutcome;

  if (fallbackModel && fallbackModel !== primaryModel) {
    const fallbackOutcome = await attemptModel(fallbackModel, "low");
    if (fallbackOutcome) return fallbackOutcome;
  }

  return deterministicFallback(
    "Live Gemini model was unavailable or returned invalid structured output; showing rule-based Quick guidance."
  );
}
