import { z } from "zod";

const roundConfigSchema = z.object({
  type: z.enum(["coding", "system_design", "api_backend", "domain_specific"]),
  enabled: z.boolean(),
  durationMinutes: z.number().min(15).max(180),
  weight: z.number().min(0).max(100),
  promptFocus: z.string().min(2),
});

const evaluationPreferencesSchema = z.object({
  strictness: z.enum(["supportive", "balanced", "high_bar", "signal_first"]),
  communicationWeight: z.number().min(0).max(100),
  problemSolvingWeight: z.number().min(0).max(100),
  codeQualityWeight: z.number().min(0).max(100),
  systemDesignWeight: z.number().min(0).max(100),
});

export const onboardingSchema = z.object({
  companyName: z.string().min(2),
  hiringScale: z.string().min(2),
  adminName: z.string().min(2),
  adminEmail: z.string().email(),
  adminPassword: z.string().min(8),
  roleTitle: z.string().min(2),
  roleOverview: z.string().min(12),
  experienceLevel: z.enum(["intern", "fresher", "experienced"]),
  requiredSkills: z.array(z.string().min(1)).min(1),
  templateName: z.string().min(2),
  difficulty: z.enum(["easy", "medium", "hard"]),
  roundConfigs: z.array(roundConfigSchema).min(1),
  evaluationPreferences: evaluationPreferencesSchema,
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
