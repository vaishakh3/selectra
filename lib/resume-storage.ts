import path from "node:path";

export const RESUME_UPLOAD_DIR = path.join(process.cwd(), "uploads", "resumes");
export const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_RESUME_MIME_TYPES = ["application/pdf"];

export function sanitizeFileSegment(value: string) {
  return value.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
}

export function buildResumeStorageName(args: {
  organizationId: string;
  candidateEmail: string;
  originalName: string;
}) {
  const extension = path.extname(args.originalName || ".pdf") || ".pdf";
  const baseName = sanitizeFileSegment(
    `${args.organizationId}-${args.candidateEmail.toLowerCase()}`,
  );

  return `${baseName}${extension.toLowerCase()}`;
}
