import type { UserRole } from "@prisma/client";
import type { NextRequest } from "next/server";

import { apiError } from "@/backend/api/route-helpers";
import { getSessionFromRequest } from "@/backend/auth/session";
import { prisma } from "@/db/prisma";

export type ApiSession = {
  userId: string;
  organizationId: string;
  role: UserRole;
  candidateId: string | null;
  name: string;
  email: string;
};

export async function requireApiSession(
  request: NextRequest,
  allowedRoles?: UserRole[],
) {
  const token = getSessionFromRequest(request);

  if (!token) {
    return { error: apiError("Unauthorized", 401) };
  }

  const user = await prisma.user.findUnique({
    where: { id: token.sub },
    select: {
      id: true,
      organizationId: true,
      role: true,
      candidateId: true,
      name: true,
      email: true,
    },
  });

  if (!user || user.organizationId !== token.organizationId) {
    return { error: apiError("Unauthorized", 401) };
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return { error: apiError("Forbidden", 403) };
  }

  return {
    session: {
      userId: user.id,
      organizationId: user.organizationId,
      role: user.role,
      candidateId: user.candidateId,
      name: user.name,
      email: user.email,
    } satisfies ApiSession,
  };
}
