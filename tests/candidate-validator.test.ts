import test from "node:test";
import assert from "node:assert/strict";

import { validateCandidateIntake } from "@/backend/validators/candidate";

test("validateCandidateIntake trims accepted values", () => {
  const result = validateCandidateIntake({
    fullName: "  Ada Lovelace  ",
    email: "  ada@example.com ",
    linkedinUrl: " https://linkedin.com/in/ada ",
  });

  assert.equal(result.fullName, "Ada Lovelace");
  assert.equal(result.email, "ada@example.com");
  assert.equal(result.linkedinUrl, "https://linkedin.com/in/ada");
});

test("validateCandidateIntake rejects invalid emails", () => {
  assert.throws(() =>
    validateCandidateIntake({
      fullName: "Candidate",
      email: "not-an-email",
      linkedinUrl: "",
    }),
  );
});
