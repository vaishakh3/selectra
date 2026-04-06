import crypto from "node:crypto";

import { prisma } from "@/db/prisma";
import { GeminiProvider } from "@/ai/providers/gemini-provider";
import { GroqProvider } from "@/ai/providers/groq-provider";
import { OpenAIProvider } from "@/ai/providers/openai-provider";
import { parseJsonFromText } from "@/ai/parser";
import type { AIProvider } from "@/ai/provider-types";
import type { AiProviderName } from "@/lib/types";

function hashValue(value: string) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function resolveProviderName(preferred?: string | null): AiProviderName {
  const envProvider = process.env.AI_PROVIDER;
  const candidate = preferred ?? envProvider ?? "openai";

  if (candidate === "groq" || candidate === "gemini" || candidate === "openai") {
    return candidate;
  }

  return "openai";
}

export function hasProviderCredentials(providerName: AiProviderName) {
  if (providerName === "openai") {
    return Boolean(process.env.OPENAI_API_KEY);
  }

  if (providerName === "groq") {
    return Boolean(process.env.GROQ_API_KEY);
  }

  return Boolean(process.env.GEMINI_API_KEY);
}

export function createProvider(providerName: AiProviderName): AIProvider {
  if (providerName === "openai") {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is not configured");
    }

    return new OpenAIProvider({
      apiKey,
      model: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
    });
  }

  if (providerName === "groq") {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      throw new Error("GROQ_API_KEY is not configured");
    }

    return new GroqProvider({
      apiKey,
      model: process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile",
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  return new GeminiProvider({
    apiKey,
    model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
  });
}

export async function generateCachedText(args: {
  organizationId: string;
  preferredProvider?: string | null;
  cacheNamespace: string;
  prompt: string;
}) {
  const providerName = resolveProviderName(args.preferredProvider);
  const promptHash = hashValue(args.prompt);
  const cacheKey = `${providerName}:${args.cacheNamespace}:${promptHash}`;

  const cached = await prisma.aICache.findUnique({
    where: {
      organizationId_cacheKey: {
        organizationId: args.organizationId,
        cacheKey,
      },
    },
  });

  if (cached) {
    return {
      provider: providerName,
      text: cached.responseText,
      fromCache: true,
    };
  }

  const provider = createProvider(providerName);
  const text = await provider.generateText(args.prompt);

  await prisma.aICache.upsert({
    where: {
      organizationId_cacheKey: {
        organizationId: args.organizationId,
        cacheKey,
      },
    },
    update: {
      promptHash,
      responseText: text,
    },
    create: {
      organizationId: args.organizationId,
      provider: providerName,
      cacheKey,
      promptHash,
      responseText: text,
    },
  });

  return {
    provider: providerName,
    text,
    fromCache: false,
  };
}

export async function generateStructuredOutput<T>(args: {
  organizationId: string;
  preferredProvider?: string | null;
  cacheNamespace: string;
  prompt: string;
}) {
  const result = await generateCachedText(args);
  return parseJsonFromText<T>(result.text);
}
