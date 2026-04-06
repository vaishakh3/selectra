import { z } from "zod";

export const candidatePayloadSchema = z.object({
  fullName: z.string().trim().min(2),
  email: z.string().trim().email(),
  linkedinUrl: z.string().trim().url().optional().or(z.literal("")),
  manualSkills: z.array(z.string().trim()).default([]),
});

export function validateCandidateIntake(input: {
  fullName: string;
  email: string;
  linkedinUrl?: string;
}) {
  return candidatePayloadSchema.parse({
    fullName: input.fullName,
    email: input.email,
    linkedinUrl: input.linkedinUrl || "",
    manualSkills: [],
  });
}
