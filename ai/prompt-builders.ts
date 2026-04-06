import type {
  CopilotInsight,
  InterviewAgenda,
  InterviewScorecard,
  StructuredCandidateProfile,
} from "@/lib/types";

export function buildResumeExtractionPrompt(input: {
  roleTitle: string;
  requiredSkills: string[];
  resumeText: string;
  manualSkills: string[];
}) {
  return `
You are extracting a structured candidate profile for a technical interview workflow.

Return JSON only in this exact shape:
{
  "headline": "string",
  "skills": ["string"],
  "projects": [
    {
      "name": "string",
      "summary": "string",
      "tech": ["string"]
    }
  ],
  "yearsOfExperience": "string",
  "strengths": ["string"],
  "stretchAreas": ["string"],
  "rawSummary": "string"
}

Role title: ${input.roleTitle}
Required skills: ${input.requiredSkills.join(", ")}
Manual skills: ${input.manualSkills.join(", ")}
Resume:
${input.resumeText}
`.trim();
}

export function buildQuestionGenerationPrompt(input: {
  roleTitle: string;
  templateName: string;
  difficulty: string;
  experienceLevel: string;
  roundSummary: string;
  candidate: StructuredCandidateProfile;
}) {
  return `
Design an adaptive technical interview agenda.

Rules:
- 70% of questions should lean on the candidate's demonstrated strengths.
- 30% should intentionally stretch them into adjacent skills.
- This interview is for early-career final-year CSE students, so keep the tone supportive and the difficulty mostly easy-to-medium.
- Prefer practical campus-hiring questions over senior-level production architecture.
- For coding rounds, generate LeetCode-style DSA questions using arrays, strings, hash maps, stacks, queues, sorting, binary search, two pointers, sliding window, or simple recursion.
- Avoid hard dynamic programming, distributed systems internals, and deeply specialized puzzles unless the template explicitly demands it.
- For database rounds, prefer SQL questions using a clearly defined schema and ask for straightforward joins, grouping, filtering, ranking, or subqueries.
- For system design rounds, keep the scope small: simple modules, entities, APIs, data flow, validation, caching, and scaling basics.
- For API/backend rounds, focus on CRUD, request/response design, schema modeling, auth basics, pagination, validation, and error handling.
- For domain-specific rounds, prefer theory and fundamentals from DSA, DBMS, OOP, OS, CN, or web basics.
- Every prompt should be solvable in an interview setting without requiring long implementation time.
- Return JSON only in this exact shape:
{
  "summary": "string",
  "candidateStrengthBias": 70,
  "questions": [
    {
      "id": "string",
      "roundType": "coding | system_design | api_backend | domain_specific",
      "title": "string",
      "prompt": "string",
      "strengthsTargeted": ["string"],
      "stretchTargeted": ["string"],
      "rubric": ["string"],
      "expectedSignals": ["string"]
    }
  ],
  "adaptationNotes": ["string"]
}

Role: ${input.roleTitle}
Template: ${input.templateName}
Difficulty: ${input.difficulty}
Experience level: ${input.experienceLevel}
Rounds: ${input.roundSummary}
Candidate profile:
${JSON.stringify(input.candidate, null, 2)}
`.trim();
}

export function buildCopilotPrompt(input: {
  transcript: string;
  questionTitle: string;
  code?: string;
}) {
  return `
You are an interviewer copilot. Analyze the candidate response and return JSON only.

Shape:
{
  "summary": "string",
  "followUps": ["string"],
  "concerns": ["string"],
  "positives": ["string"],
  "missedEdgeCases": ["string"],
  "recommendation": "string",
  "nextDifficultyShift": "maintain | raise | lower"
}

Question: ${input.questionTitle}
Transcript:
${input.transcript}

Code:
${input.code ?? "No code provided"}
`.trim();
}

export function buildReportPrompt(input: {
  roleTitle: string;
  candidateName: string;
  agenda: InterviewAgenda;
  timeline: string;
  latestInsights: CopilotInsight[];
}) {
  return `
Create a final interview report with scoring and a hiring recommendation.

Return JSON only in this exact shape:
{
  "overall": 0,
  "dimensions": [
    {
      "label": "Problem Solving",
      "score": 0,
      "rationale": "string"
    }
  ],
  "verdict": "HIRE | HOLD | REJECT",
  "strengths": ["string"],
  "weaknesses": ["string"],
  "summary": "string"
}

Role: ${input.roleTitle}
Candidate: ${input.candidateName}
Agenda:
${JSON.stringify(input.agenda, null, 2)}

Timeline:
${input.timeline}

Insights:
${JSON.stringify(input.latestInsights, null, 2)}
`.trim();
}

export function ensureScorecardShape(scorecard: InterviewScorecard): InterviewScorecard {
  return scorecard;
}
