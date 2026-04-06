import { NextRequest } from "next/server";

import { apiError, apiSuccess } from "@/backend/api/route-helpers";
import { requireApiSession } from "@/backend/auth/api-session";

export async function GET(request: NextRequest) {
  const auth = await requireApiSession(request);
  if ("error" in auth) {
    return auth.error;
  }

  return apiSuccess({ session: auth.session, user: auth.session });
}
