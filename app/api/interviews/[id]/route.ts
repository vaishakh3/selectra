import { NextRequest } from "next/server";

import { apiError, apiSuccess, getErrorMessage } from "@/backend/api/route-helpers";
import { requireApiSession } from "@/backend/auth/api-session";
import { getInterviewBundle, updateInterviewWorkspace } from "@/backend/services/interview-service";
import { updateInterviewSchema } from "@/backend/validators/interview";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSession(request);
  if ("error" in auth) {
    return auth.error;
  }

  try {
    const { id } = await params;
    const interview = await getInterviewBundle(id, {
      sub: auth.session.userId,
      organizationId: auth.session.organizationId,
      role: auth.session.role,
      candidateId: auth.session.candidateId,
      name: auth.session.name,
      email: auth.session.email,
    });
    return apiSuccess(interview);
  } catch (error) {
    return apiError(getErrorMessage(error), 404);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSession(request);
  if ("error" in auth) {
    return auth.error;
  }

  try {
    const { id } = await params;
    const body = updateInterviewSchema.parse(await request.json());
    const interview = await updateInterviewWorkspace({
      interviewId: id,
      session: {
        sub: auth.session.userId,
        organizationId: auth.session.organizationId,
        role: auth.session.role,
        candidateId: auth.session.candidateId,
        name: auth.session.name,
        email: auth.session.email,
      },
      timeline: body.timeline,
      codeSnapshots: body.codeSnapshots,
      evaluationDraft: body.evaluationDraft,
      activeRound: body.activeRound,
      status: body.status,
    });

    return apiSuccess(interview);
  } catch (error) {
    return apiError(getErrorMessage(error), 400);
  }
}
