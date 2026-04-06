export type AiProviderName = "openai" | "groq" | "gemini";

export type ExperienceLevel = "intern" | "fresher" | "experienced";

export type InterviewRoundType =
  | "coding"
  | "system_design"
  | "api_backend"
  | "domain_specific";

export type InterviewLanguage = "javascript" | "python" | "java" | "cpp";

export type StrictnessLevel =
  | "supportive"
  | "balanced"
  | "high_bar"
  | "signal_first";

export interface InterviewRoundConfig {
  type: InterviewRoundType;
  enabled: boolean;
  durationMinutes: number;
  weight: number;
  promptFocus: string;
}

export interface EvaluationPreferences {
  strictness: StrictnessLevel;
  communicationWeight: number;
  problemSolvingWeight: number;
  codeQualityWeight: number;
  systemDesignWeight: number;
}

export interface CandidateProject {
  name: string;
  summary: string;
  tech: string[];
}

export interface StructuredCandidateProfile {
  headline: string;
  skills: string[];
  projects: CandidateProject[];
  yearsOfExperience: string;
  strengths: string[];
  stretchAreas: string[];
  rawSummary: string;
}

export interface InterviewQuestion {
  id: string;
  roundType: InterviewRoundType;
  title: string;
  prompt: string;
  strengthsTargeted: string[];
  stretchTargeted: string[];
  rubric: string[];
  expectedSignals: string[];
}

export interface InterviewAgenda {
  summary: string;
  candidateStrengthBias: number;
  questions: InterviewQuestion[];
  adaptationNotes: string[];
}

export interface InterviewTimelineEvent {
  id: string;
  timestamp: string;
  type: "system" | "candidate" | "interviewer" | "ai";
  title: string;
  body: string;
  meta?: Record<string, string | number | boolean>;
}

export interface CodeSnapshot {
  id: string;
  timestamp: string;
  language: InterviewLanguage;
  code: string;
  note?: string;
}

export interface CopilotInsight {
  summary: string;
  followUps: string[];
  concerns: string[];
  positives: string[];
  missedEdgeCases: string[];
  recommendation: string;
  nextDifficultyShift: "maintain" | "raise" | "lower";
}

export interface InterviewEvaluationDraft {
  notes: string;
  latestInsights: Array<{
    createdAt: string;
    insight: CopilotInsight;
  }>;
  tabSwitchCount: number;
}

export interface ScoreDimension {
  label: string;
  score: number;
  rationale: string;
}

export interface InterviewScorecard {
  overall: number;
  dimensions: ScoreDimension[];
  verdict: "HIRE" | "HOLD" | "REJECT";
  strengths: string[];
  weaknesses: string[];
  summary: string;
}

export interface DashboardMetric {
  label: string;
  value: string;
  helper: string;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
}
