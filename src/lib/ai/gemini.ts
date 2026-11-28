import { GoogleGenAI } from "@google/genai";
import type { AirContextBundle } from "@/types/air-quality";
import type {
  AssistantActionSuggestion,
  AssistantApiResult,
  AssistantPlanResponse,
} from "@/types/assistant";
import type { MinimalHouseholdContext } from "@/types/household";
import type {
  DeterministicPlanResult,
  PlannedAction,
  RecommendationId,
} from "@/types/recommendations";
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

const RESPONSE_SCHEMA_OBJECT: Record<string, unknown> = {
  ...ASSISTANT_RESPONSE_JSON_SCHEMA,
};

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
              schema: RESPONSE_SCHEMA_OBJECT,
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

function toAssistantActionSuggestion(action: PlannedAction): AssistantActionSuggestion {
  return {
    recommendationId: action.recommendationId,
    title: action.title,
    timeWindow: action.timeWindow,
    whyForThisFamily: action.whyForThisFamily,
    steps: action.steps.slice(0, 3),
    effort: action.effort,
    cost: action.cost,
    impactType: action.impactType,
    impactExplanation: action.impactExplanation,
    evidenceIds: action.evidenceIds,
  };
}

function buildDataCaveat(air: AirContextBundle): string | null {
  if (air.isDemo) {
    return `${air.demoLabel ?? "DEMO DATA — NOT LIVE"} — simulated values for demonstration only.`;
  }
  if (air.officialAqi.status === "unavailable") {
    return "Official CPCB AQI is unavailable here. Modelled Open-Meteo/CAMS trends and any raw station readings are relative planning context, not verified safe thresholds.";
  }
  return null;
}

function buildMedicalFallbackResponse(params: {
  plan: DeterministicPlanResult;
  dataCaveat: string | null;
  isHindi: boolean;
}): AssistantPlanResponse {
  return {
    summary: params.isHindi
      ? "गंभीर या बढ़ते साँस के लक्षणों के लिए कृपया इस ऐप पर निर्भर न रहें—तुरंत डॉक्टर या आपातकालीन चिकित्सा सहायता लें।"
      : "For severe or worsening breathing symptoms, please seek urgent medical evaluation immediately rather than relying on home air tips alone.",
    dataCaveat: params.dataCaveat,
    actions: params.plan.actions
      .filter((a) => a.recommendationId === "R04" || a.recommendationId === "R02")
      .slice(0, 2)
      .map(toAssistantActionSuggestion),
    nextStep: params.isHindi
      ? "तुरंत नज़दीकी डॉक्टर या आपातकालीन सेवा से संपर्क करें और धुएँ से दूर शांत कमरे में रहें।"
      : "Seek urgent clinical care immediately and move the person to a smoke-free indoor space.",
    followUpQuestion: null,
  };
}

function buildCookingFallbackResponse(params: {
  plan: DeterministicPlanResult;
  dataCaveat: string | null;
  isHindi: boolean;
}): AssistantPlanResponse {
  const cookingIds: RecommendationId[] = ["R06", "R08", "R05", "R04"];
  const selected = params.plan.actions.filter((a) =>
    cookingIds.includes(a.recommendationId)
  );
  return {
    summary: params.isHindi
      ? `खाना बनाते समय धुआँ बाहर निकालना ज़रूरी है: किचन चिमनी/एग्जॉस्ट चलाएँ या किचन की खिड़की थोड़ी खोलें और अंदर का दरवाज़ा बंद रखें। ${params.plan.bestVentilationWindow.windowLabel} पर कम प्रदूषण वाले समय में कमरे की हवा बदलें।`
      : `Always exhaust cooking smoke safely outdoors—run your kitchen exhaust or crack a kitchen window with the inner door shut rather than sealing a gas kitchen. For general room airing, look at ${params.plan.bestVentilationWindow.windowLabel}.`,
    dataCaveat: params.dataCaveat,
    actions: selected.slice(0, 3).map(toAssistantActionSuggestion),
    nextStep: params.isHindi
      ? "खाना बनाने के बाद 15 मिनट तक किचन एग्जॉस्ट चलाएँ और अंदर के कमरों का दरवाज़ा बंद रखें।"
      : "Run outdoor kitchen exhaust for 15 minutes after cooking and keep inner living-room doors closed.",
    followUpQuestion: params.isHindi
      ? "क्या आपके किचन में बाहर निकलने वाली चिमनी, एग्जॉस्ट पंखा, या केवल खिड़की है?"
      : "Do you use an outdoor-venting chimney, exhaust fan, or window-only ventilation?",
  };
}

function buildMobilityFallbackResponse(params: {
  plan: DeterministicPlanResult;
  dataCaveat: string | null;
  isHindi: boolean;
}): AssistantPlanResponse {
  const mobilityIds: RecommendationId[] = ["R01", "R02", "R11", "R03"];
  const selected = params.plan.actions.filter((a) =>
    mobilityIds.includes(a.recommendationId)
  );
  const cannotVerify = params.plan.safetyPosture === "unverified_conditions";
  const isBlocked =
    params.plan.safetyPosture === "severe_advisory" ||
    params.plan.safetyPosture === "high_pollution_caution" ||
    cannotVerify;

  const summary = params.isHindi
    ? isBlocked
      ? cannotVerify
        ? "ताज़ा आधिकारिक CPCB AQI उपलब्ध न होने के कारण बाहर की हवा सुरक्षित होने की पुष्टि नहीं की जा सकती। पैदल/साइकिल या बाहरी खेल से पहले स्थानीय आधिकारिक बुलेटिन जांचें और बंद वाहन या इनडोर गतिविधि चुनें।"
        : "आधिकारिक उच्च-प्रदूषण चेतावनी सक्रिय है: अभी बाहर कठिन व्यायाम और खुला सफ़र न करें। बंद सार्वजनिक परिवहन, कारपूल, या घर के भीतर व्यायाम चुनें।"
      : "आधिकारिक CPCB AQI उपलब्ध नहीं है, इसलिए मॉडल ट्रेंड को सुरक्षित न मानें—बाहरी खेल से पहले स्थानीय बुलेटिन जांचें और भीड़भाड़ के समय बंद वाहन चुनें।"
    : isBlocked
      ? cannotVerify
        ? "I cannot verify current air conditions as safe because official CPCB AQI or fresh readings are missing. Check your local official bulletin before walking, cycling, or outdoor sport, and prefer enclosed transit or indoor movement."
        : `${params.plan.safetyHeadline}: outdoor strenuous exercise and active commuting are not advised right now. Choose enclosed transit, carpooling, or indoor movement instead.`
      : `${params.plan.safetyHeadline}. Official CPCB AQI is unavailable, so avoid treating modelled trends as safe—check local bulletins for sports and prefer enclosed or consolidated trips during peak traffic.`;

  return {
    summary,
    dataCaveat: params.dataCaveat,
    actions: selected.slice(0, 3).map(toAssistantActionSuggestion),
    nextStep: params.isHindi
      ? "स्थानीय CPCB / SPCB बुलेटिन जाँचें और प्रदूषण अधिक होने पर व्यायाम घर के भीतर करें।"
      : "Verify your local CPCB / SPCB advisory and switch high-exertion outdoor plans indoors if pollution is high.",
    followUpQuestion: params.isHindi
      ? "क्या आप घर के अंदर की कसरत या साझा सफ़र की योजना देखना चाहेंगे?"
      : "Would you like indoor activity ideas or help planning a shared commute?",
  };
}

function buildPurifierFallbackResponse(params: {
  plan: DeterministicPlanResult;
  dataCaveat: string | null;
  isHindi: boolean;
}): AssistantPlanResponse {
  const purifierRec = RECOMMENDATION_LIBRARY.R09;
  const ozoneRec = RECOMMENDATION_LIBRARY.R10;

  const actions: AssistantActionSuggestion[] = [
    ...params.plan.actions
      .filter((a) => a.recommendationId === "R04")
      .slice(0, 1)
      .map(toAssistantActionSuggestion),
    {
      recommendationId: "R10",
      title: ozoneRec.shortTitle,
      timeWindow: "Anytime indoors",
      whyForThisFamily:
        "Ozone irritates lungs; switching off unverified ionisers keeps indoor air safer at zero cost.",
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
  ];

  if (params.plan.allowedRecommendationIds.includes("R09")) {
    actions.push({
      recommendationId: "R09",
      title: purifierRec.shortTitle,
      timeWindow: "Bedroom / main room",
      whyForThisFamily:
        "Supplemental HEPA filtration works best with doors closed and CADR matched to room size.",
      steps: [
        "Match CADR to your bedroom floor area rather than running a tiny unit in an open hall.",
        "Vacuum pre-filters weekly and replace HEPA filters on schedule.",
      ],
      effort: "medium",
      cost: "optional_purchase",
      impactType: "routine_completed",
      impactExplanation: "Counts as 1 routine completed (does not promise % exposure drop).",
      evidenceIds: purifierRec.evidenceIds,
    });
  }

  return {
    summary: params.isHindi
      ? "खरीदारी से पहले मुफ़्त स्रोत नियंत्रण शुरू करें (अगरबत्ती/कॉइल बंद करना, गीला पोछा, रसोई धुआँ बाहर निकालना)। पौधे कमरे की हवा साफ़ नहीं करते; यदि प्यूरीफ़ायर चुनें तो कमरे के आकार के अनुसार असली HEPA लें और ओज़ोन/आयनाइज़र से बचें।"
      : "Start with free source control (skipping incense/coils, damp mopping, venting cooking smoke) before buying devices. Plants do not effectively clean room air; if buying a purifier, pick true HEPA sized to room CADR and avoid ozone generators or ozone-emitting ionisers.",
    dataCaveat: params.dataCaveat,
    actions,
    nextStep: params.isHindi
      ? "किसी भी उपकरण पर निर्णय लेने से पहले Home Air की मुफ़्त स्रोत-नियंत्रण सूची पूरी करें।"
      : "Complete the free Home Air source-control checklist before evaluating any purifier purchase.",
    followUpQuestion: params.isHindi
      ? "क्या आप जानना चाहेंगे कि घर के किस कमरे को पहले प्राथमिकता दें?"
      : "Would you like help checking which room to prioritise first?",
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
  const dataCaveat = buildDataCaveat(params.air);

  if (params.medicalNotice) {
    return buildMedicalFallbackResponse({ plan, dataCaveat, isHindi });
  }

  if (params.mode === "chat" && q) {
    if (/(cook|window|ventilat|kitchen|smoke|tadka|khidki|rasoi)/.test(q)) {
      return buildCookingFallbackResponse({ plan, dataCaveat, isHindi });
    }
    if (/(walk|cycl|run|jog|exercise|sport|school|commute|travel|metro|bike|scoot)/.test(q)) {
      return buildMobilityFallbackResponse({ plan, dataCaveat, isHindi });
    }
    if (/(purifier|hepa|ozone|ionis|plant|money|free|cheap|cost)/.test(q)) {
      return buildPurifierFallbackResponse({ plan, dataCaveat, isHindi });
    }
  }

  return {
    summary: isHindi
      ? `${plan.safetyHeadline}। आज के लिए मुख्य कदम: घर के भीतर धुआँ रोकें, खाना पकाते समय एग्जॉस्ट चलाएँ, और बाहर के सक्रिय व्यायाम से पहले आधिकारिक AQI जाँचें।`
      : `${plan.safetyHeadline}. ${plan.safetySummary}`,
    dataCaveat,
    actions: plan.actions.slice(0, 4).map(toAssistantActionSuggestion),
    nextStep: isHindi
      ? "स्थानीय आधिकारिक CPCB चेतावनी जाँचें और घर के भीतर धुआँ नियंत्रण से शुरुआत करें।"
      : plan.actions[0]?.steps[0] ??
        "Check your local official CPCB advisory and start with indoor source control.",
    followUpQuestion:
      params.mode === "daily_plan"
        ? isHindi
          ? "रसोई के वेंटिलेशन, स्कूल आने-जाने या कम-लागत घरेलू उपायों के बारे में पूछें।"
          : "Ask about cooking ventilation, school commute options, or low-cost indoor checks."
        : null,
  };
}

async function runModelWithSingleRepair(params: {
  client: GeminiInteractionsClient;
  modelName: string;
  thinkingLevel: "low" | "medium";
  promptInput: string;
  allowedRecommendationIds: RecommendationId[];
  safetyPosture: DeterministicPlanResult["safetyPosture"];
  officialAqiAvailable: boolean;
  medicalNotice?: string;
  generatedAt: string;
}): Promise<AssistantApiResult | null> {
  try {
    const first = await params.client.createInteraction({
      model: params.modelName,
      input: params.promptInput,
      systemInstruction: SAANSATHI_SYSTEM_INSTRUCTION,
      thinkingLevel: params.thinkingLevel,
    });
    if (!first.outputText) return null;

    const firstCheck = validateAndFilterAssistantOutput({
      rawText: first.outputText,
      allowedRecommendationIds: params.allowedRecommendationIds,
      safetyPosture: params.safetyPosture,
      officialAqiAvailable: params.officialAqiAvailable,
    });
    if (firstCheck.ok && firstCheck.data) {
      return {
        source: "gemini",
        modelUsed: params.modelName,
        medicalEscalationNotice: params.medicalNotice,
        response: firstCheck.data,
        generatedAt: params.generatedAt,
      };
    }

    const repairPrompt = `${params.promptInput}\n\nREPAIR INSTRUCTION: Your previous JSON failed server validation (${firstCheck.reasons.join("; ")}). Return ONLY valid JSON matching the exact schema, using ONLY recommendationIds in allowedRecommendationCatalog, and strictly obeying all safety restrictions.`;
    const repaired = await params.client.createInteraction({
      model: params.modelName,
      input: repairPrompt,
      systemInstruction: SAANSATHI_SYSTEM_INSTRUCTION,
      thinkingLevel: "low",
    });
    if (!repaired.outputText) return null;

    const secondCheck = validateAndFilterAssistantOutput({
      rawText: repaired.outputText,
      allowedRecommendationIds: params.allowedRecommendationIds,
      safetyPosture: params.safetyPosture,
      officialAqiAvailable: params.officialAqiAvailable,
    });
    if (!secondCheck.ok || !secondCheck.data) return null;

    return {
      source: "gemini",
      modelUsed: params.modelName,
      medicalEscalationNotice: params.medicalNotice,
      response: secondCheck.data,
      generatedAt: params.generatedAt,
    };
  } catch {
    return null;
  }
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

  const sharedAttempt = {
    client,
    promptInput,
    allowedRecommendationIds: params.deterministicPlan.allowedRecommendationIds,
    safetyPosture: params.deterministicPlan.safetyPosture,
    officialAqiAvailable: params.air.officialAqi.status === "available",
    medicalNotice,
    generatedAt,
  };

  const primaryOutcome = await runModelWithSingleRepair({
    ...sharedAttempt,
    modelName: primaryModel,
    thinkingLevel: "medium",
  });
  if (primaryOutcome) return primaryOutcome;

  if (fallbackModel && fallbackModel !== primaryModel) {
    const fallbackOutcome = await runModelWithSingleRepair({
      ...sharedAttempt,
      modelName: fallbackModel,
      thinkingLevel: "low",
    });
    if (fallbackOutcome) return fallbackOutcome;
  }

  return deterministicFallback(
    "Live Gemini model was unavailable or returned invalid structured output; showing rule-based Quick guidance."
  );
}
