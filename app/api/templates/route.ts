import { NextRequest } from "next/server";

import { apiError, apiSuccess, getErrorMessage } from "@/backend/api/route-helpers";
import { requireApiSession } from "@/backend/auth/api-session";
import { createTemplate, listTemplates } from "@/backend/services/template-service";
import { templateCreateSchema } from "@/backend/validators/template";

export async function GET(request: NextRequest) {
  const auth = await requireApiSession(request, ["ADMIN", "INTERVIEWER"]);
  if ("error" in auth) {
    return auth.error;
  }

  const templates = await listTemplates(auth.session.organizationId);
  return apiSuccess(templates);
}

export async function POST(request: NextRequest) {
  const auth = await requireApiSession(request, ["ADMIN", "INTERVIEWER"]);
  if ("error" in auth) {
    return auth.error;
  }

  try {
    const body = templateCreateSchema.parse(await request.json());
    const template = await createTemplate({
      organizationId: auth.session.organizationId,
      ...body,
    });

    return apiSuccess(template, { status: 201 });
  } catch (error) {
    return apiError(getErrorMessage(error), 400);
  }
}
