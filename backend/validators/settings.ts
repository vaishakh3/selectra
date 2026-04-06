import { z } from "zod";

export const aiProviderSchema = z.object({
  provider: z.enum(["openai", "groq", "gemini"]),
});
