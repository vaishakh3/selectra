import vm from "node:vm";

import type { InterviewLanguage } from "@/lib/types";

const DEFAULT_JUDGE0_URL = "https://ce.judge0.com";

const STATIC_JUDGE0_LANGUAGE_IDS: Record<InterviewLanguage, number> = {
  javascript: 63,
  python: 71,
  java: 62,
  cpp: 54,
};

const JUDGE0_LANGUAGE_ALIASES: Record<InterviewLanguage, string[]> = {
  javascript: ["javascript", "node.js", "nodejs", "ecmascript"],
  python: ["python", "python 3", "python3", "cpython"],
  java: ["java", "openjdk", "jdk"],
  cpp: ["c++", "cpp", "gnu++", "clang++"],
};

type Judge0LanguageCatalogEntry = {
  id: number;
  name: string;
};

let judge0LanguageCache:
  | {
      url: string;
      ids: Record<InterviewLanguage, number>;
    }
  | null = null;

function getJudge0Url() {
  return (process.env.JUDGE0_URL || DEFAULT_JUDGE0_URL).replace(/\/+$/, "");
}

function normalizeJudge0LanguageName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9+.#]+/g, " ").trim();
}

function scoreJudge0LanguageMatch(language: InterviewLanguage, name: string) {
  const normalizedName = normalizeJudge0LanguageName(name);
  const aliases = JUDGE0_LANGUAGE_ALIASES[language];

  for (const alias of aliases) {
    if (normalizedName === alias) {
      return 100;
    }
  }

  for (const alias of aliases) {
    if (normalizedName.startsWith(alias)) {
      return 75;
    }
  }

  for (const alias of aliases) {
    if (normalizedName.includes(alias)) {
      return 50;
    }
  }

  return -1;
}

export function findJudge0LanguageId(
  language: InterviewLanguage,
  catalog: Judge0LanguageCatalogEntry[],
) {
  let bestMatch: { id: number; score: number } | null = null;

  for (const entry of catalog) {
    const score = scoreJudge0LanguageMatch(language, entry.name);
    if (score < 0) {
      continue;
    }

    if (!bestMatch || score > bestMatch.score) {
      bestMatch = { id: entry.id, score };
    }
  }

  return bestMatch?.id ?? null;
}

function getFallbackJudge0LanguageId(language: InterviewLanguage) {
  const envMap: Partial<Record<InterviewLanguage, string | undefined>> = {
    javascript: process.env.JUDGE0_LANGUAGE_ID_JAVASCRIPT,
    python: process.env.JUDGE0_LANGUAGE_ID_PYTHON,
    java: process.env.JUDGE0_LANGUAGE_ID_JAVA,
    cpp: process.env.JUDGE0_LANGUAGE_ID_CPP,
  };

  const configuredId = Number(envMap[language]);
  if (Number.isInteger(configuredId) && configuredId > 0) {
    return configuredId;
  }

  return STATIC_JUDGE0_LANGUAGE_IDS[language];
}

async function loadJudge0LanguageCatalog(fetchImpl: typeof fetch, judge0Url: string) {
  const response = await fetchImpl(`${judge0Url}/languages`, {
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`Judge0 languages endpoint failed (${response.status}).`);
  }

  const catalog = (await response.json()) as Judge0LanguageCatalogEntry[];
  const ids = {
    javascript:
      findJudge0LanguageId("javascript", catalog) ?? getFallbackJudge0LanguageId("javascript"),
    python: findJudge0LanguageId("python", catalog) ?? getFallbackJudge0LanguageId("python"),
    java: findJudge0LanguageId("java", catalog) ?? getFallbackJudge0LanguageId("java"),
    cpp: findJudge0LanguageId("cpp", catalog) ?? getFallbackJudge0LanguageId("cpp"),
  } satisfies Record<InterviewLanguage, number>;

  judge0LanguageCache = {
    url: judge0Url,
    ids,
  };

  return ids;
}

async function resolveJudge0LanguageId(
  language: InterviewLanguage,
  fetchImpl: typeof fetch = fetch,
) {
  const judge0Url = getJudge0Url();

  if (judge0LanguageCache?.url === judge0Url) {
    return {
      judge0Url,
      languageId: judge0LanguageCache.ids[language],
    };
  }

  try {
    const ids = await loadJudge0LanguageCatalog(fetchImpl, judge0Url);
    return {
      judge0Url,
      languageId: ids[language],
    };
  } catch {
    return {
      judge0Url,
      languageId: getFallbackJudge0LanguageId(language),
    };
  }
}

function formatExecutionDetail(result: {
  stderr?: string;
  compile_output?: string;
  message?: string;
  status?: {
    description: string;
  };
}) {
  return result.stderr ?? result.compile_output ?? result.message ?? "";
}

export async function runCode(args: {
  language: InterviewLanguage;
  code: string;
  stdin?: string;
}) {
  if (args.language === "javascript") {
    const output: string[] = [];

    try {
      const script = new vm.Script(args.code);
      const result = script.runInNewContext(
        {
          console: {
            log: (...parts: unknown[]) => output.push(parts.map(String).join(" ")),
          },
          input: args.stdin ?? "",
        },
        {
          timeout: 1500,
        },
      );

      return {
        status: "success" as const,
        stdout: output.length
          ? output.join("\n")
          : result === undefined
            ? "Program executed without console output."
            : String(result),
        stderr: "",
      };
    } catch (error) {
      return {
        status: "error" as const,
        stdout: output.join("\n"),
        stderr: error instanceof Error ? error.message : "Execution failed.",
      };
    }
  }

  const { judge0Url, languageId } = await resolveJudge0LanguageId(args.language);

  try {
    const response = await fetch(
      `${judge0Url}/submissions?base64_encoded=false&wait=true`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          source_code: args.code,
          language_id: languageId,
          stdin: args.stdin ?? "",
        }),
      },
    );

    if (!response.ok) {
      return {
        status: "error" as const,
        stdout: "",
        stderr: `Remote execution service failed (${response.status}).`,
        detail: "Judge0 submission rejected.",
      };
    }

    const result = (await response.json()) as {
      stdout?: string;
      stderr?: string;
      compile_output?: string;
      message?: string;
      status?: {
        description: string;
      };
    };

    const stderr = formatExecutionDetail(result);
    return {
      status: stderr ? ("error" as const) : ("success" as const),
      stdout: result.stdout ?? "",
      stderr,
      detail: result.status?.description,
    };
  } catch (error) {
    return {
      status: "error" as const,
      stdout: "",
      stderr:
        error instanceof Error
          ? `Judge0 is unavailable right now. ${error.message}`
          : "Judge0 is unavailable right now.",
      detail: "Remote execution fallback failed.",
    };
  }
}
