import type {
  AiProviderName,
  ExperienceLevel,
  InterviewLanguage,
  InterviewRoundType,
} from "@/lib/types";

export const APP_NAME = "Selectra";

export const AI_PROVIDERS: {
  value: AiProviderName;
  label: string;
  helper: string;
}[] = [
  {
    value: "openai",
    label: "OpenAI",
    helper: "Balanced reasoning and structured outputs.",
  },
  {
    value: "groq",
    label: "Groq",
    helper: "Fast iteration for interview copilot prompts.",
  },
  {
    value: "gemini",
    label: "Gemini",
    helper: "Multimodal-ready provider for future resume enrichment.",
  },
];

export const EXPERIENCE_LEVELS: { value: ExperienceLevel; label: string }[] = [
  { value: "intern", label: "Intern" },
  { value: "fresher", label: "Fresher" },
  { value: "experienced", label: "Experienced" },
];

export const INTERVIEW_ROUNDS: {
  value: InterviewRoundType;
  label: string;
  description: string;
}[] = [
  {
    value: "coding",
    label: "Coding",
    description: "Live implementation, debugging, and edge-case reasoning.",
  },
  {
    value: "system_design",
    label: "System Design",
    description: "Low-level architecture and tradeoff analysis.",
  },
  {
    value: "api_backend",
    label: "API / Backend",
    description: "Service design, contracts, resilience, and data flow.",
  },
  {
    value: "domain_specific",
    label: "Domain Specific",
    description: "Role-specific depth on tooling, domain logic, or product area.",
  },
];

export const SUPPORTED_LANGUAGES: {
  value: InterviewLanguage;
  label: string;
}[] = [
  { value: "javascript", label: "JavaScript" },
  { value: "python", label: "Python" },
  { value: "java", label: "Java" },
  { value: "cpp", label: "C++" },
];

export const DEFAULT_SKILL_LIBRARY = [
  "TypeScript",
  "JavaScript",
  "Node.js",
  "React",
  "Next.js",
  "Express",
  "PostgreSQL",
  "Prisma",
  "Redis",
  "GraphQL",
  "REST APIs",
  "System Design",
  "Docker",
  "AWS",
  "CI/CD",
  "Python",
  "Java",
  "C++",
  "Data Structures",
  "Algorithms",
  "Testing",
  "Microservices",
  "Kafka",
  "Security",
];

export const DEMO_CREDENTIALS = [
  { role: "Admin", email: "admin@demo-talent.example", password: "Password123!" },
  {
    role: "Interviewer",
    email: "interviewer@demo-talent.example",
    password: "Password123!",
  },
  {
    role: "Candidate",
    email: "candidate@demo-talent.example",
    password: "Password123!",
  },
];
