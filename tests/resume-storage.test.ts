import test from "node:test";
import assert from "node:assert/strict";

import {
  buildResumeStorageName,
  sanitizeFileSegment,
  MAX_RESUME_SIZE_BYTES,
  ACCEPTED_RESUME_MIME_TYPES,
} from "@/lib/resume-storage";

test("sanitizeFileSegment strips unsafe characters", () => {
  assert.equal(sanitizeFileSegment(" ACME / alice@example.com "), "ACME-alice-example.com");
});

test("buildResumeStorageName keeps lowercase extension", () => {
  const fileName = buildResumeStorageName({
    organizationId: "org_123",
    candidateEmail: "Alice+Test@Example.com",
    originalName: "Resume.PDF",
  });

  assert.equal(fileName, "org_123-alice-test-example.com.pdf");
});

test("resume storage constants match expected upload limits", () => {
  assert.equal(MAX_RESUME_SIZE_BYTES, 5 * 1024 * 1024);
  assert.deepEqual(ACCEPTED_RESUME_MIME_TYPES, ["application/pdf"]);
});
