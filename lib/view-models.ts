import type {
  CodeSnapshot,
  DashboardMetric,
  EvaluationPreferences,
  InterviewAgenda,
  InterviewEvaluationDraft,
  InterviewRoundConfig,
  InterviewScorecard,
  InterviewTimelineEvent,
  StructuredCandidateProfile,
} from "@/lib/types";

export interface DashboardSnapshot {
  organization: {
    id: string;
    name: string;
    preferredAiProvider: string | null;
  };
  session: {
    sub: string;
    organizationId: string;
    role: "ADMIN" | "INTERVIEWER" | "CANDIDATE";
    candidateId?: string | null;
    name: string;
    email: string;
  };
  metrics: DashboardMetric[];
  templates: Array<{
    id: string;
    name: string;
    overview: string | null;
    difficulty: "EASY" | "MEDIUM" | "HARD";
    createdAt: string;
    role: {
      id: string;
      title: string;
      experienceLevel: "INTERN" | "FRESHER" | "EXPERIENCED";
      requiredSkills: string[];
    };
    roundConfigs: InterviewRoundConfig[];
    evaluationPreferences: EvaluationPreferences;
  }>;
  candidates: Array<{
    id: string;
    fullName: string;
    email: string;
    linkedinUrl: string | null;
    resumeFileName: string | null;
    hasResume: boolean;
    manualSkills: string[];
    structuredProfile: StructuredCandidateProfile;
    createdAt: string;
  }>;
  interviews: Array<{
    id: string;
    title: string;
    status: "DRAFT" | "SCHEDULED" | "LIVE" | "COMPLETED";
    difficulty: "EASY" | "MEDIUM" | "HARD";
    updatedAt: string;
    candidate: {
      id: string;
      fullName: string;
    };
    template: {
      id: string;
      name: string;
      roleTitle: string;
    };
    interviewer: {
      id: string;
      name: string;
    } | null;
    reportId: string | null;
  }>;
  reports: Array<{
    id: string;
    interviewId: string;
    verdict: "HIRE" | "HOLD" | "REJECT";
    summary: string;
    candidateName: string;
    updatedAt: string;
  }>;
  team: Array<{
    id: string;
    name: string;
    email: string;
    role: "ADMIN" | "INTERVIEWER" | "CANDIDATE";
    title: string | null;
  }>;
}

export interface InterviewBundle {
  id: string;
  title: string;
  status: "DRAFT" | "SCHEDULED" | "LIVE" | "COMPLETED";
  difficulty: "EASY" | "MEDIUM" | "HARD";
  activeRound: number;
  scheduledAt: string | null;
  startedAt: string | null;
  endedAt: string | null;
  createdAt: string;
  agenda: InterviewAgenda;
  timeline: InterviewTimelineEvent[];
  codeSnapshots: CodeSnapshot[];
  evaluationDraft: InterviewEvaluationDraft;
  candidate: {
    id: string;
    fullName: string;
    email: string;
    linkedinUrl: string | null;
    resumeFileName: string | null;
    hasResume: boolean;
    manualSkills: string[];
    structuredProfile: StructuredCandidateProfile;
  };
  template: {
    id: string;
    name: string;
    difficulty: "EASY" | "MEDIUM" | "HARD";
    roundConfigs: InterviewRoundConfig[];
    evaluationPreferences: EvaluationPreferences;
    role: {
      id: string;
      title: string;
      experienceLevel: "INTERN" | "FRESHER" | "EXPERIENCED";
      requiredSkills: string[];
    };
  };
  interviewer: {
    id: string;
    name: string;
    email: string;
    role: "ADMIN" | "INTERVIEWER" | "CANDIDATE";
  } | null;
  reportId: string | null;
}

export interface ReportBundle {
  interviewId: string;
  reportId: string | null;
  generatedAt: string;
  verdict: "HIRE" | "HOLD" | "REJECT";
  scorecard: InterviewScorecard;
  timeline: InterviewTimelineEvent[];
  codeSnapshots: CodeSnapshot[];
  evaluationDraft: InterviewEvaluationDraft;
  candidate: {
    id: string;
    fullName: string;
    email: string;
    structuredProfile: StructuredCandidateProfile;
  };
  template: {
    id: string;
    name: string;
    roleTitle: string;
    roundConfigs: InterviewRoundConfig[];
  };
  summary: string;
  strengths: string[];
  weaknesses: string[];
}
