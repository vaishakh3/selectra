import { NextRequest } from "next/server";

import { apiError, apiSuccess, getErrorMessage } from "@/backend/api/route-helpers";
import { requireApiSession } from "@/backend/auth/api-session";
import { executeInterviewCode } from "@/backend/services/interview-service";
import { runCodeSchema } from "@/backend/validators/interview";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSession(request);
  if ("error" in auth) {
    return auth.error;
  }

  try {
    const { id } = await params;
    const body = runCodeSchema.parse(await request.json());
    const result = await executeInterviewCode({
      interviewId: id,
      session: {
        sub: auth.session.userId,
        organizationId: auth.session.organizationId,
        role: auth.session.role,
        candidateId: auth.session.candidateId,
        name: auth.session.name,
        email: auth.session.email,
      },
      ...body,
    });

    return apiSuccess(result);
  } catch (error) {
    return apiError(getErrorMessage(error), 400);
  }
}
