import type { ImpactType, RecommendationId } from "./recommendations";

export interface LoggedActionEntry {
  id: string;
  recommendationId: RecommendationId;
  title: string;
  impactType: ImpactType;
  timeWindow?: string;
  vehicleKmAvoided: number;
  outdoorBlockRescheduled: boolean;
  indoorSourceAction: boolean;
  communityChallengeId?: string;
  notes?: string;
  completedAt: string;
}

export interface ImpactSummary {
  outdoorBlocksRescheduled: number;
  vehicleKmAvoided: number;
  indoorSourceActionsCompleted: number;
  cleanAirRoutineCompletions: number;
  communityActionsCompleted: number;
}

export interface CommunityChallenge {
  id: string;
  title: string;
  summary: string;
  steps: string[];
  recommendationId: RecommendationId;
  cadenceLabel: string;
  demoParticipantCount: number;
  isDemoData: true;
  demoNote: string;
}
