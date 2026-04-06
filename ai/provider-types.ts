import type { AiProviderName } from "@/lib/types";

export interface AIProvider {
  name: AiProviderName;
  generateText(prompt: string): Promise<string>;
}

export interface AIProviderOptions {
  apiKey: string;
  model: string;
}
