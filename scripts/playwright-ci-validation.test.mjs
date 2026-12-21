import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";

const workflowPath = fileURLToPath(new URL("../.github/workflows/ci.yml", import.meta.url));
const workflow = await readFile(workflowPath, "utf8");

test("Playwright CI jobs use an Ubuntu image supported by the pinned Playwright release", () => {
  for (const jobName of ["playwright-dependencies", "e2e-critical", "full-playwright"]) {
    const job = workflow.match(
      new RegExp(
        `^  ${jobName}:\\r?\\n([\\s\\S]*?)(?=^  [A-Za-z0-9_-]+:\\r?\\n|(?![\\s\\S]))`,
        "m",
      ),
    );

    assert.ok(job, `Expected workflow job ${jobName}`);
    assert.match(job[1], /^\s+runs-on: ubuntu-24\.04\s*$/m, `${jobName} runner`);
  }
});
