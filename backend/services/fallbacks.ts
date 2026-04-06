import { nanoid } from "nanoid";

import { DEFAULT_SKILL_LIBRARY } from "@/lib/constants";
import { clamp, unique } from "@/lib/utils";
import type {
  CodeSnapshot,
  CopilotInsight,
  InterviewAgenda,
  InterviewQuestion,
  InterviewRoundConfig,
  InterviewScorecard,
  InterviewTimelineEvent,
  StructuredCandidateProfile,
} from "@/lib/types";

function extractSkills(text: string) {
  const lower = text.toLowerCase();

  return DEFAULT_SKILL_LIBRARY.filter((skill) =>
    lower.includes(skill.toLowerCase()),
  );
}

function inferYearsOfExperience(text: string) {
  const match = text.match(/(\d+)\+?\s+years?/i);

  if (match) {
    return `${match[1]} years`;
  }

  if (/intern/i.test(text)) {
    return "Intern-level exposure";
  }

  if (/engineer|developer|analyst/i.test(text)) {
    return "1-3 years estimated";
  }

  return "Early-career";
}

function extractProjects(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return lines
    .filter((line) => /project|built|developed|designed|launched/i.test(line))
    .slice(0, 3)
    .map((line, index) => ({
      name: `Project ${index + 1}`,
      summary: line,
      tech: extractSkills(line).slice(0, 4),
    }));
}

export function buildHeuristicCandidateProfile(args: {
  resumeText: string;
  manualSkills: string[];
  requiredSkills: string[];
  candidateName: string;
}): StructuredCandidateProfile {
  const inferredSkills = extractSkills(args.resumeText);
  const skills = unique([
    ...args.manualSkills,
    ...inferredSkills,
    ...args.requiredSkills.filter((skill) =>
      args.resumeText.toLowerCase().includes(skill.toLowerCase()),
    ),
  ]);
  const strengths = skills.slice(0, 5);
  const stretchAreas = args.requiredSkills.filter(
    (skill) => !skills.some((candidateSkill) => candidateSkill.toLowerCase() === skill.toLowerCase()),
  );

  return {
    headline: `${args.candidateName} shows strongest signal in ${strengths.slice(0, 3).join(", ") || "general engineering fundamentals"}.`,
    skills,
    projects: extractProjects(args.resumeText),
    yearsOfExperience: inferYearsOfExperience(args.resumeText),
    strengths,
    stretchAreas: stretchAreas.slice(0, 4),
    rawSummary: args.resumeText.slice(0, 1000),
  };
}

function createQuestion(args: {
  roundType: InterviewQuestion["roundType"];
  title: string;
  prompt: string;
  strengths: string[];
  stretch: string[];
  rubric?: string[];
  expectedSignals?: string[];
}): InterviewQuestion {
  return {
    id: nanoid(10),
    roundType: args.roundType,
    title: args.title,
    prompt: args.prompt,
    strengthsTargeted: args.strengths,
    stretchTargeted: args.stretch,
    rubric:
      args.rubric ?? [
        "Clarifies assumptions before diving deep.",
        "Explains tradeoffs crisply under time pressure.",
        "Demonstrates a practical and testable approach.",
      ],
    expectedSignals:
      args.expectedSignals ?? [
        "Structured communication",
        "Comfort with edge cases",
        "Ability to adapt after feedback",
      ],
  };
}

export function buildHeuristicAgenda(args: {
  roleTitle: string;
  difficulty: string;
  roundConfigs: InterviewRoundConfig[];
  candidate: StructuredCandidateProfile;
  requiredSkills: string[];
}): InterviewAgenda {
  const strengthSkills = args.candidate.strengths.length
    ? args.candidate.strengths
    : args.candidate.skills;
  const stretchSkills = args.candidate.stretchAreas.length
    ? args.candidate.stretchAreas
    : args.requiredSkills.filter(
        (skill) =>
          !strengthSkills.some((candidateSkill) => candidateSkill.toLowerCase() === skill.toLowerCase()),
      );

  const questions = args.roundConfigs
    .filter((round) => round.enabled)
    .map((round, index) => {
      const dominantSkill =
        strengthSkills[index % Math.max(strengthSkills.length, 1)] ??
        args.requiredSkills[0] ??
        "problem solving";
      const stretchSkill =
        stretchSkills[index % Math.max(stretchSkills.length, 1)] ??
        args.requiredSkills[1] ??
        "databases";

      if (round.type === "coding") {
        return createQuestion({
          roundType: "coding",
          title: `Easy-medium DSA problem on ${dominantSkill}`,
          prompt: `Ask one LeetCode-style DSA question at easy-to-medium level. Keep it suitable for a final-year CSE student. Use familiar patterns like arrays, strings, hash maps, stacks, queues, binary search, two pointers, or sliding window. Anchor the story lightly around ${dominantSkill}, and add one gentle follow-up around ${stretchSkill}. Ask the candidate to explain time and space complexity, cover edge cases, and test with 2-3 sample inputs.`,
          strengths: [dominantSkill],
          stretch: [stretchSkill],
          rubric: [
            "Chooses a straightforward approach before optimizing.",
            "Explains time and space complexity clearly.",
            "Covers common edge cases without overengineering.",
          ],
          expectedSignals: [
            "Comfort with core DSA patterns",
            "Readable implementation",
            "Basic complexity awareness",
          ],
        });
      }

      if (round.type === "system_design") {
        return createQuestion({
          roundType: "system_design",
          title: `Simple system design around ${dominantSkill}`,
          prompt: `Ask a simple, interview-friendly system design question suitable for a campus hire. Focus on basic components, data flow, entities, APIs, and a few tradeoffs. Good scope: a mini task manager, student portal module, restaurant order tracker, URL shortener basics, or notification flow. Keep the design grounded in ${dominantSkill}, and use ${stretchSkill} only as a light follow-up.`,
          strengths: [dominantSkill],
          stretch: [stretchSkill],
          rubric: [
            "Breaks the problem into sensible components.",
            "Defines entities or APIs with clarity.",
            "Discusses basic scaling, validation, or caching sensibly.",
          ],
          expectedSignals: [
            "Logical decomposition",
            "Entity and API clarity",
            "Simple tradeoff discussion",
          ],
        });
      }

      if (round.type === "api_backend") {
        return createQuestion({
          roundType: "api_backend",
          title: `CRUD API and SQL reasoning on ${dominantSkill}`,
          prompt: `Ask an easy-to-medium backend question that combines simple REST API design with database reasoning. Define a small schema first, then ask for 1-2 SQL queries and a basic endpoint design. Focus on validation, joins, filters, pagination, status codes, and error handling. Keep it relevant to ${dominantSkill}, with ${stretchSkill} as a mild extension.`,
          strengths: [dominantSkill],
          stretch: [stretchSkill],
          rubric: [
            "Designs practical endpoints and request/response shapes.",
            "Writes correct SQL for common scenarios.",
            "Handles validation and failure cases cleanly.",
          ],
          expectedSignals: [
            "Comfort with CRUD flows",
            "Schema and query understanding",
            "API basics and error handling",
          ],
        });
      }

      return createQuestion({
        roundType: "domain_specific",
        title: `CS fundamentals and theory check`,
        prompt: `Ask short theory questions suitable for a final-year CSE student. Prefer fundamentals from DSA, DBMS, OOP, OS, computer networks, HTTP, or web basics. Start from a topic related to ${dominantSkill}, then add one follow-up connected to ${stretchSkill}. Keep the goal to clarity of understanding, not memorized jargon.`,
        strengths: [dominantSkill],
        stretch: [stretchSkill],
        rubric: [
          "Explains fundamentals in simple language.",
          "Gives examples instead of only definitions.",
          "Shows conceptual correctness without needing heavy prompting.",
        ],
        expectedSignals: [
          "Strong CS basics",
          "Clear explanation style",
          "Ability to connect theory to practice",
        ],
      });
    });

  return {
    summary: `Interview plan tuned for ${args.roleTitle} with a campus-hiring friendly easy-to-medium progression and a 70/30 balance between proven strengths and stretch areas.`,
    candidateStrengthBias: 70,
    questions,
    adaptationNotes: [
      "Start with confidence-building easy questions before moving to medium follow-ups.",
      "Prefer practical DSA, SQL, API, and theory questions over senior-level architecture.",
      "Use hints if needed and reward clear thinking, not just perfect final answers.",
    ],
  };
}

export function buildHeuristicCopilotInsight(args: {
  transcript: string;
  questionTitle: string;
  code?: string;
}): CopilotInsight {
  const transcript = args.transcript.toLowerCase();
  const concernSignals = [];
  const positives = [];

  if (/not sure|maybe|i think|probably/.test(transcript)) {
    concernSignals.push("Reasoning sounds tentative in key moments.");
  }

  if (/edge case|tradeoff|complexity|test/.test(transcript)) {
    positives.push("Candidate is surfacing important engineering dimensions.");
  }

  if (args.code && /todo|fixme/.test(args.code.toLowerCase())) {
    concernSignals.push("Code still contains placeholders or unfinished reasoning.");
  }

  if (args.code && /map|filter|reduce|class|function/.test(args.code)) {
    positives.push("The implementation shows familiarity with expressive language constructs.");
  }

  return {
    summary: `On "${args.questionTitle}", the candidate shows ${
      positives.length ? "constructive signal" : "partial signal"
    } with room to tighten precision.`,
    followUps: [
      "What edge case would break your current approach first?",
      "If latency doubled, what would you change in the design or code path?",
      "How would you test this before shipping it to production?",
    ],
    concerns: concernSignals.length
      ? concernSignals
      : ["Push for more explicit tradeoff justification before moving on."],
    positives: positives.length
      ? positives
      : ["Candidate stays engaged and can continue with the next probe."],
    missedEdgeCases: [
      "Failure handling and invalid input scenarios.",
      "Scaling assumptions under peak load.",
    ],
    recommendation: concernSignals.length > positives.length ? "maintain" : "raise",
    nextDifficultyShift: concernSignals.length > positives.length ? "maintain" : "raise",
  };
}

export function buildHeuristicScorecard(args: {
  timeline: InterviewTimelineEvent[];
  codeSnapshots: CodeSnapshot[];
  insights: CopilotInsight[];
}): InterviewScorecard {
  const positiveCount = args.insights.reduce((total, insight) => total + insight.positives.length, 0);
  const concernCount = args.insights.reduce((total, insight) => total + insight.concerns.length, 0);
  const codeSignal = args.codeSnapshots.length > 0 ? 8 : 0;
  const timelineSignal = Math.min(args.timeline.length, 10);
  const base = 68 + positiveCount * 3 - concernCount * 2 + codeSignal + timelineSignal;
  const overall = clamp(base, 35, 96);

  return {
    overall,
    dimensions: [
      {
        label: "Problem Solving",
        score: clamp(overall + 2, 40, 98),
        rationale: "Derived from structure, decomposition quality, and follow-up handling.",
      },
      {
        label: "Code Quality",
        score: clamp(overall - 3 + codeSignal, 35, 96),
        rationale: "Based on code snapshots, edge-case coverage, and implementation clarity.",
      },
      {
        label: "System Design Thinking",
        score: clamp(overall - 1 + Math.round(timelineSignal / 2), 35, 95),
        rationale: "Weighted by tradeoff awareness and reasoning about scale or failure handling.",
      },
      {
        label: "Communication",
        score: clamp(overall + 1, 40, 97),
        rationale: "Anchored on response clarity, pacing, and ability to explain decisions.",
      },
    ],
    verdict: overall >= 80 ? "HIRE" : overall >= 65 ? "HOLD" : "REJECT",
    strengths: [
      "Builds from familiar strengths before stretching into adjacent topics.",
      "Shows enough signal to support a structured hiring conversation.",
    ],
    weaknesses: [
      "Needs sharper articulation on failure modes and edge cases.",
      "Would benefit from more explicit testing and tradeoff language.",
    ],
    summary:
      "The candidate demonstrates meaningful potential, with strongest signal in the areas already present on the resume and moderate risk around rigor under stretch scenarios.",
  };
}
