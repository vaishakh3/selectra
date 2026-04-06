import { InterviewStatus } from "@prisma/client";
import { nanoid } from "nanoid";

import { buildCopilotPrompt, buildQuestionGenerationPrompt } from "@/ai/prompt-builders";
import { generateStructuredOutput, hasProviderCredentials, resolveProviderName } from "@/ai";
import type { AuthTokenPayload } from "@/backend/auth/token";
import {
  buildHeuristicAgenda,
  buildHeuristicCopilotInsight,
} from "@/backend/services/fallbacks";
import {
  enabledRounds,
  formatRoundSummary,
  parseJson,
} from "@/backend/services/helpers";
import { runCode } from "@/backend/services/code-runner-service";
import { prisma } from "@/db/prisma";
import type {
  CodeSnapshot,
  CopilotInsight,
  InterviewAgenda,
  InterviewEvaluationDraft,
  InterviewRoundConfig,
  InterviewTimelineEvent,
  StructuredCandidateProfile,
} from "@/lib/types";

function serializeInterview(interview: Awaited<ReturnType<typeof fetchInterviewEntity>>) {
  const agenda = parseJson<InterviewAgenda>(interview.agenda, {
    summary: "",
    candidateStrengthBias: 70,
    questions: [],
    adaptationNotes: [],
  });
  const timeline = parseJson<InterviewTimelineEvent[]>(interview.timeline, []);
  const codeSnapshots = parseJson<CodeSnapshot[]>(interview.codeSnapshots, []);
  const evaluationDraft = parseJson<InterviewEvaluationDraft>(interview.evaluationDraft, {
    notes: "",
    latestInsights: [],
    tabSwitchCount: 0,
  });

  return {
    id: interview.id,
    title: interview.title,
    status: interview.status,
    difficulty: interview.difficulty,
    activeRound: interview.activeRound,
    scheduledAt: interview.scheduledAt?.toISOString() ?? null,
    startedAt: interview.startedAt?.toISOString() ?? null,
    endedAt: interview.endedAt?.toISOString() ?? null,
    createdAt: interview.createdAt.toISOString(),
    agenda,
    timeline,
    codeSnapshots,
    evaluationDraft,
    candidate: {
      id: interview.candidate.id,
      fullName: interview.candidate.fullName,
      email: interview.candidate.email,
      linkedinUrl: interview.candidate.linkedinUrl,
      resumeFileName: interview.candidate.resumeFileName,
      hasResume: Boolean(interview.candidate.resumeStoragePath),
      manualSkills: interview.candidate.manualSkills,
      structuredProfile:
        interview.candidate.structuredProfile as unknown as StructuredCandidateProfile,
    },
    template: {
      id: interview.template.id,
      name: interview.template.name,
      difficulty: interview.template.difficulty,
      roundConfigs: interview.template.roundConfigs as unknown as InterviewRoundConfig[],
      evaluationPreferences: interview.template.evaluationPreferences as any,
      role: {
        id: interview.template.roleDefinition.id,
        title: interview.template.roleDefinition.title,
        experienceLevel: interview.template.roleDefinition.experienceLevel,
        requiredSkills: interview.template.roleDefinition.requiredSkills,
      },
    },
    interviewer: interview.interviewer
      ? {
          id: interview.interviewer.id,
          name: interview.interviewer.name,
          email: interview.interviewer.email,
          role: interview.interviewer.role,
        }
      : null,
    reportId: interview.report?.id ?? null,
  };
}

async function fetchInterviewEntity(interviewId: string) {
  return prisma.interviewSession.findUniqueOrThrow({
    where: { id: interviewId },
    include: {
      candidate: true,
      template: {
        include: {
          roleDefinition: true,
        },
      },
      interviewer: true,
      organization: true,
      report: true,
    },
  });
}

function assertInterviewAccess(
  interview: Awaited<ReturnType<typeof fetchInterviewEntity>>,
  session: AuthTokenPayload,
) {
  if (interview.organizationId !== session.organizationId) {
    throw new Error("Interview not found.");
  }

  if (session.role === "CANDIDATE" && interview.candidateId !== session.candidateId) {
    throw new Error("You do not have access to this interview.");
  }
}

export async function listInterviews(organizationId: string) {
  const interviews = await prisma.interviewSession.findMany({
    where: { organizationId },
    include: {
      candidate: true,
      template: {
        include: {
          roleDefinition: true,
        },
      },
      interviewer: true,
      report: true,
    },
    orderBy: {
      updatedAt: "desc",
    },
  });

  return interviews.map((interview) => ({
    id: interview.id,
    title: interview.title,
    status: interview.status,
    difficulty: interview.difficulty,
    updatedAt: interview.updatedAt.toISOString(),
    candidate: {
      id: interview.candidate.id,
      fullName: interview.candidate.fullName,
    },
    template: {
      id: interview.template.id,
      name: interview.template.name,
      roleTitle: interview.template.roleDefinition.title,
    },
    interviewer: interview.interviewer
      ? { id: interview.interviewer.id, name: interview.interviewer.name }
      : null,
    reportId: interview.report?.id ?? null,
  }));
}

export async function createInterviewSession(args: {
  organizationId: string;
  candidateId: string;
  templateId: string;
  interviewerId?: string;
  title: string;
}) {
  const [organization, candidate, template, interviewer] = await Promise.all([
    prisma.organization.findUniqueOrThrow({ where: { id: args.organizationId } }),
    prisma.candidate.findFirstOrThrow({
      where: { id: args.candidateId, organizationId: args.organizationId },
    }),
    prisma.interviewTemplate.findFirstOrThrow({
      where: { id: args.templateId, organizationId: args.organizationId },
      include: { roleDefinition: true },
    }),
    args.interviewerId
      ? prisma.user.findFirst({
          where: { id: args.interviewerId, organizationId: args.organizationId },
        })
      : Promise.resolve(null),
  ]);

  const candidateProfile = candidate.structuredProfile as unknown as StructuredCandidateProfile;
  const roundConfigs = template.roundConfigs as unknown as InterviewRoundConfig[];
  let agenda = buildHeuristicAgenda({
    roleTitle: template.roleDefinition.title,
    difficulty: template.difficulty,
    roundConfigs,
    candidate: candidateProfile,
    requiredSkills: template.roleDefinition.requiredSkills,
  });

  const providerName = resolveProviderName(organization.preferredAiProvider);
  if (hasProviderCredentials(providerName)) {
    const prompt = buildQuestionGenerationPrompt({
      roleTitle: template.roleDefinition.title,
      templateName: template.name,
      difficulty: template.difficulty,
      experienceLevel: template.roleDefinition.experienceLevel,
      roundSummary: formatRoundSummary(roundConfigs),
      candidate: candidateProfile,
    });

    const aiAgenda = await generateStructuredOutput<InterviewAgenda>({
      organizationId: organization.id,
      preferredProvider: organization.preferredAiProvider,
      cacheNamespace: `agenda:${candidate.id}:${template.id}`,
      prompt,
    });

    if (aiAgenda) {
      agenda = aiAgenda;
    }
  }

  const timeline: InterviewTimelineEvent[] = [
    {
      id: nanoid(10),
      timestamp: new Date().toISOString(),
      type: "system",
      title: "Interview created",
      body: `Prepared ${enabledRounds(roundConfigs).length} adaptive rounds for ${candidate.fullName}.`,
    },
  ];

  const evaluationDraft: InterviewEvaluationDraft = {
    notes: "",
    latestInsights: [],
    tabSwitchCount: 0,
  };

  const interview = await prisma.interviewSession.create({
    data: {
      organizationId: organization.id,
      templateId: template.id,
      candidateId: candidate.id,
      interviewerId: interviewer?.id,
      title: args.title,
      status: InterviewStatus.SCHEDULED,
      difficulty: template.difficulty,
      agenda: agenda as any,
      timeline: timeline as any,
      codeSnapshots: [] as any,
      evaluationDraft: evaluationDraft as any,
      scheduledAt: new Date(),
    },
  });

  return getInterviewBundle(interview.id, {
    sub: interviewer?.id ?? "system",
    organizationId: organization.id,
    role: interviewer?.role ?? "ADMIN",
    name: interviewer?.name ?? "System",
    email: interviewer?.email ?? "system@local",
  });
}

export async function getInterviewBundle(interviewId: string, session: AuthTokenPayload) {
  const interview = await fetchInterviewEntity(interviewId);
  assertInterviewAccess(interview, session);
  return serializeInterview(interview);
}

export async function updateInterviewWorkspace(args: {
  interviewId: string;
  session: AuthTokenPayload;
  timeline?: InterviewTimelineEvent[];
  codeSnapshots?: CodeSnapshot[];
  evaluationDraft?: InterviewEvaluationDraft;
  activeRound?: number;
  status?: "DRAFT" | "SCHEDULED" | "LIVE" | "COMPLETED";
}) {
  const interview = await fetchInterviewEntity(args.interviewId);
  assertInterviewAccess(interview, args.session);

  await prisma.interviewSession.update({
    where: { id: args.interviewId },
    data: {
      timeline: args.timeline ? (args.timeline as any) : undefined,
      codeSnapshots: args.codeSnapshots ? (args.codeSnapshots as any) : undefined,
      evaluationDraft: args.evaluationDraft ? (args.evaluationDraft as any) : undefined,
      activeRound: args.activeRound,
      status: args.status,
      startedAt:
        args.status === "LIVE" && !interview.startedAt ? new Date() : undefined,
      endedAt:
        args.status === "COMPLETED" && !interview.endedAt ? new Date() : undefined,
    },
  });

  return getInterviewBundle(args.interviewId, args.session);
}

export async function generateCopilotInsightForInterview(args: {
  interviewId: string;
  session: AuthTokenPayload;
  transcript: string;
  code?: string;
  activeQuestionId?: string;
}) {
  const interview = await fetchInterviewEntity(args.interviewId);
  assertInterviewAccess(interview, args.session);

  const agenda = parseJson<InterviewAgenda>(interview.agenda, {
    summary: "",
    candidateStrengthBias: 70,
    questions: [],
    adaptationNotes: [],
  });
  const evaluationDraft = parseJson<InterviewEvaluationDraft>(interview.evaluationDraft, {
    notes: "",
    latestInsights: [],
    tabSwitchCount: 0,
  });
  const timeline = parseJson<InterviewTimelineEvent[]>(interview.timeline, []);

  const question =
    agenda.questions.find((item) => item.id === args.activeQuestionId) ??
    agenda.questions[interview.activeRound] ??
    agenda.questions[0];

  let insight = buildHeuristicCopilotInsight({
    transcript: args.transcript,
    questionTitle: question?.title ?? "Live discussion",
    code: args.code,
  });

  const providerName = resolveProviderName(interview.organization.preferredAiProvider);
  if (hasProviderCredentials(providerName)) {
    const prompt = buildCopilotPrompt({
      transcript: args.transcript,
      questionTitle: question?.title ?? "Live discussion",
      code: args.code,
    });

    const aiInsight = await generateStructuredOutput<CopilotInsight>({
      organizationId: interview.organizationId,
      preferredProvider: interview.organization.preferredAiProvider,
      cacheNamespace: `copilot:${interview.id}:${question?.id ?? "current"}:${args.transcript.length}`,
      prompt,
    });

    if (aiInsight) {
      insight = aiInsight;
    }
  }

  const stampedInsight = {
    createdAt: new Date().toISOString(),
    insight,
  };

  const nextEvaluationDraft: InterviewEvaluationDraft = {
    ...evaluationDraft,
    latestInsights: [...evaluationDraft.latestInsights, stampedInsight].slice(-8),
  };

  const nextTimeline = [
    ...timeline,
    {
      id: nanoid(10),
      timestamp: new Date().toISOString(),
      type: "ai" as const,
      title: "Copilot refresh",
      body: insight.summary,
    },
  ];

  await prisma.interviewSession.update({
    where: { id: interview.id },
    data: {
      evaluationDraft: nextEvaluationDraft as any,
      timeline: nextTimeline as any,
    },
  });

  return {
    insight,
    evaluationDraft: nextEvaluationDraft,
  };
}

export async function executeInterviewCode(args: {
  interviewId: string;
  session: AuthTokenPayload;
  language: "javascript" | "python" | "java" | "cpp";
  code: string;
  stdin?: string;
}) {
  const interview = await fetchInterviewEntity(args.interviewId);
  assertInterviewAccess(interview, args.session);
  return runCode({
    language: args.language,
    code: args.code,
    stdin: args.stdin,
  });
}
