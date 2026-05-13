import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { runDoraPipeline } from "../src/run-pipeline.js";

function fakeExec() {
  return `node ${path.join(process.cwd(), "tests", "fake-codex.js")}`;
}

async function seedWorkspace() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "dora-run-"));
  await fs.mkdir(path.join(root, "src", "socket"), { recursive: true });
  await fs.writeFile(path.join(root, "src", "socket", "main.ts"), "import { q } from '../queryChat';\nexport const s = q;\n");
  await fs.writeFile(path.join(root, "src", "queryChat.ts"), "export const q = 1;\n");
  return root;
}

test("runDoraPipeline produces cave, explorer and executor artifacts", async () => {
  const currentExec = process.env.DORA_CODEX_EXECUTABLE;
  const workspace = await seedWorkspace();
  process.env.DORA_CODEX_EXECUTABLE = fakeExec();
  try {
    const result = await runDoraPipeline({
      workspacePath: workspace,
      problem: "trace queryChat socket spans",
      mode: "apply",
    });
    await fs.access(result.caveMan.graphPath);
    assert.ok(result.explorer.outputPaths.length >= 1);
    const explorerText = await fs.readFile(result.explorer.outputPaths[0], "utf8");
    assert.ok(explorerText.includes("src/socket/main.ts:12"));
    assert.ok(explorerText.includes("```ts"));
    assert.ok(result.stats.codexAgentsExecuted >= 2);
    assert.ok(result.executor.results.length >= 1);
    assert.ok(result.executor.manager.maxWorkers >= 1);
    assert.ok(result.executor.results.every((item) => item.blockedChangedFiles.length === 0));
    assert.ok(result.stats.totalDurationMs > 0);
    assert.ok(result.stats.agents[0].durationMs >= 0);
    assert.ok(result.stats.executorManager.executedWorkers >= 1);
    await fs.access(path.join(result.artifactsDir, "stats.json"));
    await fs.access(path.join(result.artifactsDir, "stats.md"));
    const socketText = await fs.readFile(path.join(workspace, "src", "socket", "main.ts"), "utf8");
    assert.ok(socketText.includes("dora_executor_touch"));
  } finally {
    process.env.DORA_CODEX_EXECUTABLE = currentExec;
    await fs.rm(workspace, { recursive: true, force: true });
  }
});
