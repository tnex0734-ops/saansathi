import type { EvidenceId, ImpactType, RecommendationId } from "./recommendations";

export interface AssistantActionSuggestion {
  recommendationId: RecommendationId;
  title: string;
  timeWindow: string;
  whyForThisFamily: string;
  steps: string[];
  effort: "low" | "medium" | "high";
  cost: "free" | "low" | "optional_purchase";
  impactType: ImpactType;
  impactExplanation: string;
  evidenceIds: EvidenceId[];
}

export interface AssistantPlanResponse {
  summary: string;
  dataCaveat: string | null;
  actions: AssistantActionSuggestion[];
  nextStep: string;
  followUpQuestion: string | null;
}

export interface AssistantApiResult {
  source: "gemini" | "deterministic_fallback";
  modelUsed?: string;
  fallbackReason?: string;
  medicalEscalationNotice?: string;
  response: AssistantPlanResponse;
  generatedAt: string;
}

export interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  question?: string;
  result?: AssistantApiResult;
  createdAt: string;
}
