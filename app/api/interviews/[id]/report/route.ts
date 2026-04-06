import { NextRequest } from "next/server";

import { apiError, apiSuccess, getErrorMessage } from "@/backend/api/route-helpers";
import { requireApiSession } from "@/backend/auth/api-session";
import { generateInterviewReport, getInterviewReport } from "@/backend/services/report-service";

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
    const report = await getInterviewReport(id, {
      sub: auth.session.userId,
      organizationId: auth.session.organizationId,
      role: auth.session.role,
      candidateId: auth.session.candidateId,
      name: auth.session.name,
      email: auth.session.email,
    });
    return apiSuccess(report);
  } catch (error) {
    return apiError(getErrorMessage(error), 400);
  }
}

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
    const report = await generateInterviewReport(id, {
      sub: auth.session.userId,
      organizationId: auth.session.organizationId,
      role: auth.session.role,
      candidateId: auth.session.candidateId,
      name: auth.session.name,
      email: auth.session.email,
    });
    return apiSuccess(report);
  } catch (error) {
    return apiError(getErrorMessage(error), 400);
  }
}
