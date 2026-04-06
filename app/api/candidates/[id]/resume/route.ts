import { NextRequest, NextResponse } from "next/server";

import { apiError, getErrorMessage } from "@/backend/api/route-helpers";
import { requireApiSession } from "@/backend/auth/api-session";
import { getCandidateResume } from "@/backend/services/candidate-service";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSession(request, ["ADMIN", "INTERVIEWER", "CANDIDATE"]);
  if ("error" in auth) {
    return auth.error;
  }

  try {
    const { id } = await params;

    if (auth.session.role === "CANDIDATE" && auth.session.candidateId !== id) {
      return apiError("Forbidden", 403);
    }

    const resume = await getCandidateResume({
      organizationId: auth.session.organizationId,
      candidateId: id,
    });

    return new NextResponse(resume.buffer, {
      headers: {
        "Content-Type": resume.mimeType,
        "Content-Disposition": `inline; filename="${resume.fileName}"`,
      },
    });
  } catch (error) {
    return apiError(getErrorMessage(error), 404);
  }
}
