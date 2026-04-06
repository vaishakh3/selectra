import { NextRequest } from "next/server";

import { apiError, apiSuccess, getErrorMessage } from "@/backend/api/route-helpers";
import { requireApiSession } from "@/backend/auth/api-session";
import { createInterviewSession, listInterviews } from "@/backend/services/interview-service";
import { createInterviewSchema } from "@/backend/validators/interview";

export async function GET(request: NextRequest) {
  const auth = await requireApiSession(request);
  if ("error" in auth) {
    return auth.error;
  }

  const interviews = await listInterviews(auth.session.organizationId);
  const visibleInterviews =
    auth.session.role === "CANDIDATE" && auth.session.candidateId
      ? interviews.filter((interview) => interview.candidate.id === auth.session.candidateId)
      : interviews;
  return apiSuccess(visibleInterviews);
}

export async function POST(request: NextRequest) {
  const auth = await requireApiSession(request, ["ADMIN", "INTERVIEWER"]);
  if ("error" in auth) {
    return auth.error;
  }

  try {
    const body = createInterviewSchema.parse(await request.json());
    const interview = await createInterviewSession({
      organizationId: auth.session.organizationId,
      ...body,
    });

    return apiSuccess(interview, { status: 201 });
  } catch (error) {
    return apiError(getErrorMessage(error), 400);
  }
}
