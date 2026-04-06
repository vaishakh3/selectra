import { DifficultyLevel, ExperienceLevel } from "@prisma/client";

import type {
  EvaluationPreferences,
  InterviewAgenda,
  InterviewRoundConfig,
  InterviewTimelineEvent,
} from "@/lib/types";

export function toPrismaExperienceLevel(value: string) {
  if (value === "intern") {
    return ExperienceLevel.INTERN;
  }

  if (value === "fresher") {
    return ExperienceLevel.FRESHER;
  }

  return ExperienceLevel.EXPERIENCED;
}

export function toPrismaDifficulty(value: string) {
  if (value === "easy") {
    return DifficultyLevel.EASY;
  }

  if (value === "hard") {
    return DifficultyLevel.HARD;
  }

  return DifficultyLevel.MEDIUM;
}

export function parseJson<T>(value: unknown, fallback: T) {
  if (!value) {
    return fallback;
  }

  return value as T;
}

export function enabledRounds(rounds: InterviewRoundConfig[]) {
  return rounds.filter((round) => round.enabled);
}

export function formatRoundSummary(rounds: InterviewRoundConfig[]) {
  return enabledRounds(rounds)
    .map((round) => `${round.type} (${round.durationMinutes} mins, ${round.weight}% weight)`)
    .join(", ");
}

export function serializeTimeline(timeline: InterviewTimelineEvent[]) {
  return timeline
    .map((item) => `${item.timestamp} | ${item.type} | ${item.title}: ${item.body}`)
    .join("\n");
}

export const defaultEvaluationPreferences: EvaluationPreferences = {
  strictness: "balanced",
  communicationWeight: 20,
  problemSolvingWeight: 35,
  codeQualityWeight: 25,
  systemDesignWeight: 20,
};

export const emptyAgenda: InterviewAgenda = {
  summary: "",
  candidateStrengthBias: 70,
  questions: [],
  adaptationNotes: [],
};
