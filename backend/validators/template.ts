import { z } from "zod";

import { onboardingSchema } from "@/backend/validators/onboarding";

export const templateCreateSchema = onboardingSchema.omit({
  companyName: true,
  hiringScale: true,
  adminName: true,
  adminEmail: true,
  adminPassword: true,
});
