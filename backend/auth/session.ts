import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { AUTH_COOKIE, type AuthTokenPayload, verifyAuthToken } from "@/backend/auth/token";

export async function getCurrentSession(): Promise<AuthTokenPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;

  if (!token) {
    return null;
  }

  return verifyAuthToken(token);
}

export async function getRequiredSession(
  allowedRoles?: AuthTokenPayload["role"][],
) {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/login");
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    redirect(session.role === "CANDIDATE" ? "/dashboard?view=my-loop" : "/dashboard");
  }

  return session;
}

export function getSessionFromRequest(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE)?.value;

  if (!token) {
    return null;
  }

  return verifyAuthToken(token);
}
