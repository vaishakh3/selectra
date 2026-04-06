import { NextRequest, NextResponse } from "next/server";

import { apiError, getErrorMessage } from "@/backend/api/route-helpers";
import { attachAuthCookie } from "@/backend/auth/cookies";
import { onboardOrganization } from "@/backend/services/auth-service";
import { onboardingSchema } from "@/backend/validators/onboarding";

export async function POST(request: NextRequest) {
  try {
    const body = onboardingSchema.parse(await request.json());
    const result = await onboardOrganization(body);
    const response = NextResponse.json({
      data: {
        organization: result.organization,
        template: result.template,
        roleDefinition: result.roleDefinition,
      },
    });

    return attachAuthCookie(response, result.token);
  } catch (error) {
    return apiError(getErrorMessage(error), 400);
  }
}
