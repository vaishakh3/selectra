import { buildReportPrompt } from "@/ai/prompt-builders";
import { generateStructuredOutput, hasProviderCredentials, resolveProviderName } from "@/ai";
import type { AuthTokenPayload } from "@/backend/auth/token";
import { buildHeuristicScorecard } from "@/backend/services/fallbacks";
import { parseJson, serializeTimeline } from "@/backend/services/helpers";
import { prisma } from "@/db/prisma";
import type {
  CodeSnapshot,
  InterviewAgenda,
  InterviewEvaluationDraft,
  InterviewRoundConfig,
  InterviewScorecard,
  InterviewTimelineEvent,
  StructuredCandidateProfile,
} from "@/lib/types";

function serializeReport(
  interview: Awaited<ReturnType<typeof fetchInterviewWithReport>>,
  scorecard: InterviewScorecard,
) {
  const timeline = parseJson<InterviewTimelineEvent[]>(interview.timeline, []);
  const codeSnapshots = parseJson<CodeSnapshot[]>(interview.codeSnapshots, []);
  const evaluationDraft = parseJson<InterviewEvaluationDraft>(interview.evaluationDraft, {
    notes: "",
    latestInsights: [],
    tabSwitchCount: 0,
  });

  return {
    interviewId: interview.id,
    reportId: interview.report?.id ?? null,
    generatedAt: interview.report?.updatedAt.toISOString() ?? new Date().toISOString(),
    verdict: scorecard.verdict,
    scorecard,
    timeline,
    codeSnapshots,
    evaluationDraft,
    candidate: {
      id: interview.candidate.id,
      fullName: interview.candidate.fullName,
      email: interview.candidate.email,
      structuredProfile:
        interview.candidate.structuredProfile as unknown as StructuredCandidateProfile,
    },
    template: {
      id: interview.template.id,
      name: interview.template.name,
      roleTitle: interview.template.roleDefinition.title,
      roundConfigs: interview.template.roundConfigs as unknown as InterviewRoundConfig[],
    },
    summary: scorecard.summary,
    strengths: scorecard.strengths,
    weaknesses: scorecard.weaknesses,
  };
}

async function fetchInterviewWithReport(interviewId: string) {
  return prisma.interviewSession.findUniqueOrThrow({
    where: { id: interviewId },
    include: {
      organization: true,
      candidate: true,
      template: {
        include: {
          roleDefinition: true,
        },
      },
      report: true,
    },
  });
}

function assertReportAccess(
  interview: Awaited<ReturnType<typeof fetchInterviewWithReport>>,
  session: AuthTokenPayload,
) {
  if (interview.organizationId !== session.organizationId) {
    throw new Error("Report not found.");
  }

  if (session.role === "CANDIDATE" && interview.candidateId !== session.candidateId) {
    throw new Error("You do not have access to this report.");
  }
}

export async function getInterviewReport(interviewId: string, session: AuthTokenPayload) {
  const interview = await fetchInterviewWithReport(interviewId);
  assertReportAccess(interview, session);

  if (interview.report) {
    return serializeReport(
      interview,
      interview.report.scorecard as unknown as InterviewScorecard,
    );
  }

  return generateInterviewReport(interviewId, session);
}

export async function generateInterviewReport(
  interviewId: string,
  session: AuthTokenPayload,
) {
  const interview = await fetchInterviewWithReport(interviewId);
  assertReportAccess(interview, session);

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
  let scorecard = buildHeuristicScorecard({
    timeline,
    codeSnapshots,
    insights: evaluationDraft.latestInsights.map((entry) => entry.insight),
  });

  const providerName = resolveProviderName(interview.organization.preferredAiProvider);
  if (hasProviderCredentials(providerName)) {
    const prompt = buildReportPrompt({
      roleTitle: interview.template.roleDefinition.title,
      candidateName: interview.candidate.fullName,
      agenda,
      timeline: serializeTimeline(timeline),
      latestInsights: evaluationDraft.latestInsights.map((entry) => entry.insight),
    });

    const aiScorecard = await generateStructuredOutput<InterviewScorecard>({
      organizationId: interview.organizationId,
      preferredProvider: interview.organization.preferredAiProvider,
      cacheNamespace: `report:${interview.id}:${timeline.length}:${codeSnapshots.length}`,
      prompt,
    });

    if (aiScorecard) {
      scorecard = aiScorecard;
    }
  }

  await prisma.interviewReport.upsert({
    where: { interviewId: interview.id },
    update: {
      verdict: scorecard.verdict,
      scorecard: scorecard as any,
      strengths: scorecard.strengths,
      weaknesses: scorecard.weaknesses,
      summary: scorecard.summary,
      exportedAt: new Date(),
    },
    create: {
      organizationId: interview.organizationId,
      interviewId: interview.id,
      verdict: scorecard.verdict,
      scorecard: scorecard as any,
      strengths: scorecard.strengths,
      weaknesses: scorecard.weaknesses,
      summary: scorecard.summary,
      exportedAt: new Date(),
    },
  });

  const refreshed = await fetchInterviewWithReport(interviewId);
  return serializeReport(refreshed, scorecard);
}
