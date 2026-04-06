import { NextResponse } from "next/server";

import { clearAuthCookie } from "@/backend/auth/cookies";

export async function POST() {
  return clearAuthCookie(
    NextResponse.json({
      data: {
        ok: true,
      },
    }),
  );
}
