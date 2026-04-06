import jwt from "jsonwebtoken";

export const AUTH_COOKIE = "adaptive_interview_token";

export interface AuthTokenPayload {
  sub: string;
  organizationId: string;
  role: "ADMIN" | "INTERVIEWER" | "CANDIDATE";
  candidateId?: string | null;
  name: string;
  email: string;
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return secret;
}

export function signAuthToken(payload: AuthTokenPayload) {
  return jwt.sign(payload, getJwtSecret(), {
    algorithm: "HS256",
    expiresIn: "7d",
  });
}

export function verifyAuthToken(token: string) {
  try {
    return jwt.verify(token, getJwtSecret()) as AuthTokenPayload;
  } catch {
    return null;
  }
}
