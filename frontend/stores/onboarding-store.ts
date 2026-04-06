"use client";

import { create } from "zustand";

import type { EvaluationPreferences, InterviewRoundConfig } from "@/lib/types";

type OnboardingState = {
  companyName: string;
  hiringScale: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
  roleTitle: string;
  roleOverview: string;
  experienceLevel: "intern" | "fresher" | "experienced";
  requiredSkills: string[];
  templateName: string;
  difficulty: "easy" | "medium" | "hard";
  roundConfigs: InterviewRoundConfig[];
  evaluationPreferences: EvaluationPreferences;
  update: (values: Partial<OnboardingState>) => void;
  reset: () => void;
};

const initialRounds: InterviewRoundConfig[] = [
  {
    type: "coding",
    enabled: true,
    durationMinutes: 45,
    weight: 35,
    promptFocus: "Implementation depth and debugging signal",
  },
  {
    type: "system_design",
    enabled: true,
    durationMinutes: 35,
    weight: 25,
    promptFocus: "Tradeoffs, decomposition, and low-level clarity",
  },
  {
    type: "api_backend",
    enabled: true,
    durationMinutes: 30,
    weight: 20,
    promptFocus: "Contracts, persistence, and resilience",
  },
  {
    type: "domain_specific",
    enabled: false,
    durationMinutes: 20,
    weight: 20,
    promptFocus: "Role-specific product or platform context",
  },
];

const initialEvaluation: EvaluationPreferences = {
  strictness: "balanced",
  communicationWeight: 20,
  problemSolvingWeight: 35,
  codeQualityWeight: 25,
  systemDesignWeight: 20,
};

const initialState = {
  companyName: "",
  hiringScale: "25-100 hires/year",
  adminName: "",
  adminEmail: "",
  adminPassword: "",
  roleTitle: "Backend Engineer",
  roleOverview:
    "Design and operate robust backend systems, APIs, and data flows for product teams.",
  experienceLevel: "experienced" as const,
  requiredSkills: ["Node.js", "TypeScript", "PostgreSQL", "System Design"],
  templateName: "Backend Core Loop",
  difficulty: "medium" as const,
  roundConfigs: initialRounds,
  evaluationPreferences: initialEvaluation,
};

export const useOnboardingStore = create<OnboardingState>((set) => ({
  ...initialState,
  update: (values) => set((state) => ({ ...state, ...values })),
  reset: () => set(initialState),
}));
