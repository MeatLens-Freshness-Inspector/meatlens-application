import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";

const workflowPath = fileURLToPath(new URL("../.github/workflows/ci.yml", import.meta.url));
const workflow = await readFile(workflowPath, "utf8");

test("frontend unit CI runs every deterministic shard through the blocking matrix command", () => {
  const shards = [...workflow.matchAll(
    /^[ \t]*- suite: unit shard (\d+)\/(\d+)\r?\n[ \t]+command: timeout 110s npm run test:unit:ci -w meatlens-app-frontend -- --shard=(\d+)\/(\d+)$/gm,
  )].map(([, suiteIndex, suiteCount, commandIndex, commandCount]) => ({
    suite: `${suiteIndex}/${suiteCount}`,
    command: `${commandIndex}/${commandCount}`,
  }));

  assert.deepEqual(
    shards,
    Array.from({ length: 6 }, (_, index) => ({
      suite: `${index + 1}/6`,
      command: `${index + 1}/6`,
    })),
  );
  assert.match(workflow, /- name: Run \$\{\{ matrix\.suite \}\}\r?\n[ \t]+run: \$\{\{ matrix\.command \}\}/);
});
