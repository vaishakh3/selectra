import bcrypt from "bcryptjs";
import { DifficultyLevel, ExperienceLevel, InterviewStatus } from "@prisma/client";

import { prisma } from "./prisma";
import {
  buildHeuristicAgenda,
  buildHeuristicCandidateProfile,
  buildHeuristicCopilotInsight,
  buildHeuristicScorecard,
} from "../backend/services/fallbacks";

async function main() {
  await prisma.aICache.deleteMany();
  await prisma.interviewReport.deleteMany();
  await prisma.interviewSession.deleteMany();
  await prisma.user.deleteMany();
  await prisma.candidate.deleteMany();
  await prisma.interviewTemplate.deleteMany();
  await prisma.roleDefinition.deleteMany();
  await prisma.organization.deleteMany();

  const organization = await prisma.organization.create({
    data: {
      name: "Demo Talent Labs",
      slug: "demo-talent-labs",
      hiringScale: "40-120 hires/year",
      preferredAiProvider: process.env.AI_PROVIDER ?? "openai",
    },
  });

  const roleDefinition = await prisma.roleDefinition.create({
    data: {
      organizationId: organization.id,
      title: "Graduate Software Engineer",
      overview:
        "Evaluate entry-level engineers on problem solving, DSA fundamentals, SQL, API basics, and communication.",
      experienceLevel: ExperienceLevel.FRESHER,
      requiredSkills: [
        "Data Structures",
        "Algorithms",
        "SQL",
        "DBMS",
        "REST APIs",
        "OOP",
      ],
    },
  });

  const template = await prisma.interviewTemplate.create({
    data: {
      organizationId: organization.id,
      roleDefinitionId: roleDefinition.id,
      name: "Campus Hiring Loop",
      overview: "Structured interview loop for final-year CSE students and fresh graduates.",
      difficulty: DifficultyLevel.MEDIUM,
      roundConfigs: [
        {
          type: "coding",
          enabled: true,
          durationMinutes: 35,
          weight: 35,
          promptFocus: "Easy-to-medium DSA implementation and reasoning",
        },
        {
          type: "system_design",
          enabled: true,
          durationMinutes: 20,
          weight: 15,
          promptFocus: "Simple component design and data flow",
        },
        {
          type: "api_backend",
          enabled: true,
          durationMinutes: 25,
          weight: 25,
          promptFocus: "Simple CRUD APIs, validation, and SQL reasoning",
        },
        {
          type: "domain_specific",
          enabled: true,
          durationMinutes: 20,
          weight: 25,
          promptFocus: "Theory fundamentals across DSA, DBMS, OOP, OS, and networks",
        },
      ] as any,
      evaluationPreferences: {
        strictness: "balanced",
        communicationWeight: 20,
        problemSolvingWeight: 35,
        codeQualityWeight: 25,
        systemDesignWeight: 20,
      } as any,
    },
  });

  const resumeText = `
Ananya Rao

Final-year computer science student with internship and project experience across full-stack development, SQL, and problem solving.

Experience
- Completed a software engineering internship building simple dashboard features and API integrations.
- Worked on CRUD modules, SQL queries, and frontend workflows in React and Node.js.
- Practiced data structures, algorithms, and DBMS concepts through coursework and mock interviews.

Projects
- Campus Placement Portal: built candidate registration, interview scheduling, and result-tracking modules.
- Expense Tracker API: created REST endpoints, authentication, and SQL-backed reports for a student finance app.

Skills
JavaScript, TypeScript, React, Node.js, SQL, DBMS, Data Structures, Algorithms, OOP
  `.trim();

  const structuredProfile = buildHeuristicCandidateProfile({
    resumeText,
    manualSkills: ["JavaScript", "Node.js", "SQL", "Data Structures"],
    requiredSkills: roleDefinition.requiredSkills,
    candidateName: "Ananya Rao",
  });

  const candidate = await prisma.candidate.create({
    data: {
      organizationId: organization.id,
      fullName: "Ananya Rao",
      email: "candidate@demo-talent.example",
      linkedinUrl: "https://www.linkedin.com/in/ananyarao",
      manualSkills: ["JavaScript", "Node.js", "SQL", "Data Structures"],
      resumeText,
      structuredProfile: structuredProfile as any,
    },
  });

  const passwordHash = await bcrypt.hash("Password123!", 10);

  await prisma.user.create({
    data: {
      organizationId: organization.id,
      name: "Maya Joseph",
      email: "admin@demo-talent.example",
      passwordHash,
      role: "ADMIN",
      title: "Hiring Admin",
    },
  });

  const interviewer = await prisma.user.create({
    data: {
      organizationId: organization.id,
      name: "Arun Mathew",
      email: "interviewer@demo-talent.example",
      passwordHash,
      role: "INTERVIEWER",
      title: "Software Engineer",
    },
  });

  await prisma.user.create({
    data: {
      organizationId: organization.id,
      candidateId: candidate.id,
      name: "Ananya Rao",
      email: "candidate@demo-talent.example",
      passwordHash,
      role: "CANDIDATE",
      title: "Candidate",
    },
  });

  const agenda = buildHeuristicAgenda({
    roleTitle: roleDefinition.title,
    difficulty: template.difficulty,
    roundConfigs: template.roundConfigs as any,
    candidate: structuredProfile,
    requiredSkills: roleDefinition.requiredSkills,
  });

  const liveInsight = buildHeuristicCopilotInsight({
    transcript:
      "I would first solve it using a hash map, then check edge cases like duplicate values and empty input.",
    questionTitle: agenda.questions[0]?.title ?? "Coding round",
    code: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i += 1) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
  });

  const liveInterview = await prisma.interviewSession.create({
    data: {
      organizationId: organization.id,
      templateId: template.id,
      candidateId: candidate.id,
      interviewerId: interviewer.id,
      title: "Ananya Rao · live campus loop",
      status: InterviewStatus.LIVE,
      difficulty: template.difficulty,
      agenda: agenda as any,
      activeRound: 0,
      timeline: [
        {
          id: "seed-live-1",
          timestamp: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
          type: "system",
          title: "Interview started",
          body: "Session opened with the coding round active.",
        },
        {
          id: "seed-live-2",
          timestamp: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
          type: "ai",
          title: "Copilot refresh",
          body: liveInsight.summary,
        },
      ] as any,
      codeSnapshots: [
        {
          id: "seed-live-code-1",
          timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
          language: "javascript",
          code: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i += 1) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
          note: "Two sum draft",
        },
      ] as any,
      evaluationDraft: {
        notes: "Good confidence on core DSA reasoning. Push next on complexity and edge cases.",
        latestInsights: [
          {
            createdAt: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
            insight: liveInsight,
          },
        ],
        tabSwitchCount: 1,
      } as any,
      startedAt: new Date(Date.now() - 1000 * 60 * 12),
      scheduledAt: new Date(Date.now() - 1000 * 60 * 15),
    },
  });

  const completedInsight = buildHeuristicCopilotInsight({
    transcript:
      "For the SQL part I would first join students and applications, then group by status and filter the pending records.",
    questionTitle: agenda.questions[1]?.title ?? "System design round",
    code: `SELECT s.name, a.status\nFROM students s\nJOIN applications a ON a.student_id = s.id\nWHERE a.status = 'pending';`,
  });

  const completedTimeline = [
    {
      id: "seed-report-1",
      timestamp: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
      type: "system",
      title: "Interview created",
      body: "Adaptive loop generated from candidate strengths and role requirements.",
    },
    {
      id: "seed-report-2",
      timestamp: new Date(Date.now() - 1000 * 60 * 76).toISOString(),
        type: "candidate",
        title: "Coding discussion",
        body: "Candidate solved the core array/hash-map problem and explained time complexity clearly.",
      },
    {
      id: "seed-report-3",
      timestamp: new Date(Date.now() - 1000 * 60 * 58).toISOString(),
      type: "ai",
      title: "Copilot refresh",
      body: completedInsight.summary,
    },
    {
      id: "seed-report-4",
      timestamp: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
        type: "candidate",
        title: "API and SQL round",
        body: "Handled joins, filters, and simple endpoint design with only minor prompting.",
      },
  ];

  const completedCodeSnapshots = [
    {
      id: "seed-report-code-1",
      timestamp: new Date(Date.now() - 1000 * 60 * 72).toISOString(),
      language: "javascript",
      code: `function isPalindrome(text) {\n  const cleaned = text.toLowerCase().replace(/[^a-z0-9]/g, "");\n  return cleaned === cleaned.split("").reverse().join("");\n}`,
      note: "Palindrome helper",
    },
    {
      id: "seed-report-code-2",
      timestamp: new Date(Date.now() - 1000 * 60 * 44).toISOString(),
      language: "javascript",
      code: `SELECT department_id, COUNT(*) AS student_count\nFROM students\nGROUP BY department_id\nORDER BY student_count DESC;`,
      note: "Aggregate SQL query",
    },
  ];

  const completedEvaluationDraft = {
    notes:
      "Consistent signal across coding, SQL, and API reasoning. Good fit for an entry-level software role.",
    latestInsights: [
      {
        createdAt: new Date(Date.now() - 1000 * 60 * 58).toISOString(),
        insight: completedInsight,
      },
    ],
    tabSwitchCount: 0,
  };

  const completedInterview = await prisma.interviewSession.create({
    data: {
      organizationId: organization.id,
      templateId: template.id,
      candidateId: candidate.id,
      interviewerId: interviewer.id,
      title: "Ananya Rao · completed campus loop",
      status: InterviewStatus.COMPLETED,
      difficulty: template.difficulty,
      agenda: agenda as any,
      activeRound: 3,
      timeline: completedTimeline as any,
      codeSnapshots: completedCodeSnapshots as any,
      evaluationDraft: completedEvaluationDraft as any,
      scheduledAt: new Date(Date.now() - 1000 * 60 * 100),
      startedAt: new Date(Date.now() - 1000 * 60 * 90),
      endedAt: new Date(Date.now() - 1000 * 60 * 32),
    },
  });

  const scorecard = buildHeuristicScorecard({
    timeline: completedTimeline as any,
    codeSnapshots: completedCodeSnapshots as any,
    insights: completedEvaluationDraft.latestInsights.map((entry) => entry.insight),
  });

  await prisma.interviewReport.create({
    data: {
      organizationId: organization.id,
      interviewId: completedInterview.id,
      verdict: scorecard.verdict,
      scorecard: scorecard as any,
      strengths: scorecard.strengths,
      weaknesses: scorecard.weaknesses,
      summary: scorecard.summary,
      exportedAt: new Date(),
    },
  });

  console.log("Seed complete");
  console.log(`Organization: ${organization.name}`);
  console.log(`Live interview: ${liveInterview.id}`);
  console.log(`Completed interview: ${completedInterview.id}`);
  console.log("Demo credentials:");
  console.log("  Admin: admin@demo-talent.example / Password123!");
  console.log("  Interviewer: interviewer@demo-talent.example / Password123!");
  console.log("  Candidate: candidate@demo-talent.example / Password123!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
