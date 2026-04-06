import { z } from "zod";

export const createInterviewSchema = z.object({
  candidateId: z.string().cuid(),
  templateId: z.string().cuid(),
  interviewerId: z.string().cuid().optional(),
  title: z.string().min(2),
});

export const updateInterviewSchema = z.object({
  timeline: z.array(z.any()).optional(),
  codeSnapshots: z.array(z.any()).optional(),
  evaluationDraft: z.any().optional(),
  activeRound: z.number().min(0).optional(),
  status: z.enum(["DRAFT", "SCHEDULED", "LIVE", "COMPLETED"]).optional(),
});

export const runCodeSchema = z.object({
  code: z.string().min(1),
  language: z.enum(["javascript", "python", "java", "cpp"]),
  stdin: z.string().optional(),
});

export const copilotSchema = z.object({
  transcript: z.string().min(1),
  code: z.string().optional(),
  activeQuestionId: z.string().optional(),
});
