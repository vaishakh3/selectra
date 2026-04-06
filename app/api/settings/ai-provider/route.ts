import { NextRequest } from "next/server";

import { apiError, apiSuccess, getErrorMessage } from "@/backend/api/route-helpers";
import { requireApiSession } from "@/backend/auth/api-session";
import {
  getOrganizationSettings,
  updateOrganizationProvider,
} from "@/backend/services/settings-service";
import { aiProviderSchema } from "@/backend/validators/settings";

export async function GET(request: NextRequest) {
  const auth = await requireApiSession(request, ["ADMIN", "INTERVIEWER"]);
  if ("error" in auth) {
    return auth.error;
  }

  const settings = await getOrganizationSettings(auth.session.organizationId);
  return apiSuccess(settings);
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiSession(request, ["ADMIN"]);
  if ("error" in auth) {
    return auth.error;
  }

  try {
    const body = aiProviderSchema.parse(await request.json());
    const organization = await updateOrganizationProvider({
      organizationId: auth.session.organizationId,
      provider: body.provider,
    });

    return apiSuccess({
      id: organization.id,
      preferredAiProvider: organization.preferredAiProvider,
    });
  } catch (error) {
    return apiError(getErrorMessage(error), 400);
  }
}
