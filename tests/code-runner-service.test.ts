import test from "node:test";
import assert from "node:assert/strict";

import { findJudge0LanguageId } from "@/backend/services/code-runner-service";

test("findJudge0LanguageId prefers exact alias matches", () => {
  const catalog = [
    { id: 54, name: "C++ (GCC 9.2.0)" },
    { id: 71, name: "Python (3.8.1)" },
    { id: 63, name: "JavaScript (Node.js 12.14.0)" },
  ];

  assert.equal(findJudge0LanguageId("python", catalog), 71);
  assert.equal(findJudge0LanguageId("javascript", catalog), 63);
  assert.equal(findJudge0LanguageId("cpp", catalog), 54);
});

test("findJudge0LanguageId handles alternate runtime names", () => {
  const catalog = [
    { id: 109, name: "Python 3.12.5" },
    { id: 91, name: "Java JDK 17.0.6" },
  ];

  assert.equal(findJudge0LanguageId("python", catalog), 109);
  assert.equal(findJudge0LanguageId("java", catalog), 91);
});

test("findJudge0LanguageId returns null when no language matches", () => {
  const catalog = [{ id: 1, name: "Bash (5.0.0)" }];

  assert.equal(findJudge0LanguageId("cpp", catalog), null);
});
