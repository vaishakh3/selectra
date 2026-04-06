import { NextRequest } from "next/server";

import { apiError, apiSuccess, getErrorMessage } from "@/backend/api/route-helpers";
import { requireApiSession } from "@/backend/auth/api-session";
import { createCandidateFromIntake, listCandidates } from "@/backend/services/candidate-service";
import { validateCandidateIntake } from "@/backend/validators/candidate";

export async function GET(request: NextRequest) {
  const auth = await requireApiSession(request, ["ADMIN", "INTERVIEWER", "CANDIDATE"]);
  if ("error" in auth) {
    return auth.error;
  }

  const candidates = await listCandidates(auth.session.organizationId);
  const visibleCandidates =
    auth.session.role === "CANDIDATE" && auth.session.candidateId
      ? candidates.filter((candidate) => candidate.id === auth.session.candidateId)
      : candidates;
  return apiSuccess(visibleCandidates);
}

export async function POST(request: NextRequest) {
  const auth = await requireApiSession(request, ["ADMIN", "INTERVIEWER"]);
  if ("error" in auth) {
    return auth.error;
  }

  try {
    const formData = await request.formData();
    const fullName = String(formData.get("fullName") ?? "");
    const email = String(formData.get("email") ?? "");
    const linkedinUrl = String(formData.get("linkedinUrl") ?? "");
    const manualSkills = String(formData.get("manualSkills") ?? "")
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);
    const resume = formData.get("resume");
    const resumeFile = resume instanceof File ? resume : null;

    validateCandidateIntake({ fullName, email, linkedinUrl });

    const candidate = await createCandidateFromIntake({
      organizationId: auth.session.organizationId,
      fullName,
      email,
      linkedinUrl,
      manualSkills,
      resumeFile,
    });

    return apiSuccess(candidate, { status: 201 });
  } catch (error) {
    return apiError(getErrorMessage(error), 400);
  }
}
