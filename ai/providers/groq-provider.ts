import type { AIProvider, AIProviderOptions } from "@/ai/provider-types";

type GroqResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

export class GroqProvider implements AIProvider {
  name = "groq" as const;

  constructor(private readonly options: AIProviderOptions) {}

  async generateText(prompt: string) {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.options.apiKey}`,
      },
      body: JSON.stringify({
        model: this.options.model,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) {
      throw new Error(`Groq request failed: ${response.statusText}`);
    }

    const data = (await response.json()) as GroqResponse;
    return data.choices?.[0]?.message?.content?.trim() ?? "";
  }
}
