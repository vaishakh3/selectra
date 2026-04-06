import { NextRequest, NextResponse } from "next/server";

import { apiError, getErrorMessage } from "@/backend/api/route-helpers";
import { attachAuthCookie } from "@/backend/auth/cookies";
import { loginUser } from "@/backend/services/auth-service";
import { loginSchema } from "@/backend/validators/auth";

export async function POST(request: NextRequest) {
  try {
    const body = loginSchema.parse(await request.json());
    const result = await loginUser(body);
    const response = NextResponse.json({
      data: {
        user: {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
          role: result.user.role,
        },
      },
    });

    return attachAuthCookie(response, result.token);
  } catch (error) {
    return apiError(getErrorMessage(error), 400);
  }
}
