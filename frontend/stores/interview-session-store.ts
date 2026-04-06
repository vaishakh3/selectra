"use client";

import { create } from "zustand";

import type {
  CodeSnapshot,
  CopilotInsight,
  InterviewEvaluationDraft,
  InterviewLanguage,
} from "@/lib/types";

type RunResult = {
  status: string;
  stdout: string;
  stderr: string;
  detail?: string;
} | null;

type InterviewSessionState = {
  language: InterviewLanguage;
  code: string;
  answer: string;
  notes: string;
  activeQuestionId?: string;
  latestInsight?: CopilotInsight;
  evaluationDraft: InterviewEvaluationDraft;
  runResult: RunResult;
  hydrate: (payload: {
    activeQuestionId?: string;
    codeSnapshots: CodeSnapshot[];
    evaluationDraft: InterviewEvaluationDraft;
  }) => void;
  setLanguage: (language: InterviewLanguage) => void;
  setCode: (code: string) => void;
  setAnswer: (answer: string) => void;
  setNotes: (notes: string) => void;
  setActiveQuestionId: (activeQuestionId: string) => void;
  setRunResult: (result: RunResult) => void;
  setLatestInsight: (insight: CopilotInsight) => void;
  setEvaluationDraft: (draft: InterviewEvaluationDraft) => void;
};

const blankDraft: InterviewEvaluationDraft = {
  notes: "",
  latestInsights: [],
  tabSwitchCount: 0,
};

export const useInterviewSessionStore = create<InterviewSessionState>((set) => ({
  language: "javascript",
  code: `function solve(input) {\n  return input;\n}\n\nconsole.log(solve("ready"));\n`,
  answer: "",
  notes: "",
  evaluationDraft: blankDraft,
  runResult: null,
  hydrate: ({ activeQuestionId, codeSnapshots, evaluationDraft }) =>
    set(() => ({
      activeQuestionId,
      code:
        codeSnapshots.at(-1)?.code ??
        `function solve(input) {\n  return input;\n}\n\nconsole.log(solve("ready"));\n`,
      language: codeSnapshots.at(-1)?.language ?? "javascript",
      evaluationDraft,
      notes: evaluationDraft.notes,
      latestInsight: evaluationDraft.latestInsights.at(-1)?.insight,
    })),
  setLanguage: (language) => set(() => ({ language })),
  setCode: (code) => set(() => ({ code })),
  setAnswer: (answer) => set(() => ({ answer })),
  setNotes: (notes) =>
    set((state) => ({
      notes,
      evaluationDraft: { ...state.evaluationDraft, notes },
    })),
  setActiveQuestionId: (activeQuestionId) => set(() => ({ activeQuestionId })),
  setRunResult: (runResult) => set(() => ({ runResult })),
  setLatestInsight: (latestInsight) => set(() => ({ latestInsight })),
  setEvaluationDraft: (evaluationDraft) => set(() => ({ evaluationDraft })),
}));
