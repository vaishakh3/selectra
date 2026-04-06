import type { AuthTokenPayload } from "@/backend/auth/token";
import { getOrganizationSettings } from "@/backend/services/settings-service";
import { listCandidates } from "@/backend/services/candidate-service";
import { listInterviews } from "@/backend/services/interview-service";
import { listTemplates } from "@/backend/services/template-service";
import { prisma } from "@/db/prisma";

export async function getDashboardSnapshot(session: AuthTokenPayload) {
  const [organization, templates, candidates, interviews, reports, team] = await Promise.all([
    getOrganizationSettings(session.organizationId),
    listTemplates(session.organizationId),
    listCandidates(session.organizationId),
    listInterviews(session.organizationId),
    prisma.interviewReport.findMany({
      where: { organizationId: session.organizationId },
      orderBy: { updatedAt: "desc" },
      take: 6,
      include: {
        interview: {
          include: {
            candidate: true,
          },
        },
      },
    }),
    prisma.user.findMany({
      where: { organizationId: session.organizationId },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        title: true,
      },
    }),
  ]);

  const filteredInterviews =
    session.role === "CANDIDATE" && session.candidateId
      ? interviews.filter((interview) => interview.candidate.id === session.candidateId)
      : interviews;
  const filteredCandidates =
    session.role === "CANDIDATE" && session.candidateId
      ? candidates.filter((candidate) => candidate.id === session.candidateId)
      : candidates;
  const filteredReports =
    session.role === "CANDIDATE" && session.candidateId
      ? reports.filter((report) => report.interview.candidate.id === session.candidateId)
      : reports;
  const filteredTeam =
    session.role === "CANDIDATE"
      ? team.filter((member) => member.id === session.sub)
      : team;

  return {
    organization,
    session,
    metrics: [
      {
        label: "Active templates",
        value: String(templates.length),
        helper: "Reusable loops for repeatable, structured hiring.",
      },
      {
        label: "Candidates",
        value: String(filteredCandidates.length),
        helper: "Profiles parsed into structured interview-ready signals.",
      },
      {
        label: "Live or scheduled",
        value: String(filteredInterviews.filter((item) => item.status !== "COMPLETED").length),
        helper: "Interview loops currently in motion.",
      },
      {
        label: "Reports ready",
        value: String(filteredReports.length),
        helper: "Decision-ready summaries with scorecards and verdicts.",
      },
    ],
    templates: session.role === "CANDIDATE" ? [] : templates,
    candidates: filteredCandidates,
    interviews: filteredInterviews,
    reports: filteredReports.map((report) => ({
      id: report.id,
      interviewId: report.interviewId,
      verdict: report.verdict,
      summary: report.summary,
      candidateName: report.interview.candidate.fullName,
      updatedAt: report.updatedAt.toISOString(),
    })),
    team: filteredTeam,
  };
}
