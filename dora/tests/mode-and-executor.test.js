import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { resolveRunMode } from "../src/mode.js";
import { runExecutorManager } from "../src/phases/executor-manager.js";

function fakeExec() {
  return `node ${path.join(process.cwd(), "tests", "fake-codex.js")}`;
}

test("resolveRunMode falls back to plan for plan-mode env", () => {
  const current = process.env.CODEX_COLLABORATION_MODE;
  process.env.CODEX_COLLABORATION_MODE = "Plan";
  try {
    assert.equal(resolveRunMode(""), "plan");
    assert.equal(resolveRunMode("apply"), "apply");
  } finally {
    process.env.CODEX_COLLABORATION_MODE = current;
  }
});

test("runExecutor keeps plan non-mutating and apply mutating", async () => {
  const currentExec = process.env.DORA_CODEX_EXECUTABLE;
  const workspace = await fs.mkdtemp(path.join(os.tmpdir(), "dora-executor-"));
  process.env.DORA_CODEX_EXECUTABLE = fakeExec();
  try {
    const report = path.join(workspace, "r.md");
    const ownedFile = path.join(workspace, "src", "socket", "main.ts");
    await fs.writeFile(report, "# report\n");
    await fs.mkdir(path.dirname(ownedFile), { recursive: true });
    await fs.writeFile(ownedFile, "export const before = 1;\n");
    const planRun = await runExecutorManager({
      workspacePath: workspace,
      artifactsDir: path.join(workspace, ".dora"),
      problem: "fix bug",
      mode: "plan",
      explorerResults: [{ outputPath: report, ownedFiles: ["src/socket/main.ts"] }],
    });
    assert.equal(planRun.exitCode, 0);
    assert.ok(planRun.results.length >= 1);
    const planText = await fs.readFile(ownedFile, "utf8");
    assert.ok(!planText.includes("dora_executor_touch"));
    const applyRun = await runExecutorManager({
      workspacePath: workspace,
      artifactsDir: path.join(workspace, ".dora"),
      problem: "fix bug",
      mode: "apply",
      explorerResults: [{ outputPath: report, ownedFiles: ["src/socket/main.ts"] }],
    });
    assert.equal(applyRun.exitCode, 0);
    assert.ok(applyRun.manager.executedWorkers >= 1);
    const applyText = await fs.readFile(ownedFile, "utf8");
    assert.ok(applyText.includes("dora_executor_touch"));
  } finally {
    process.env.DORA_CODEX_EXECUTABLE = currentExec;
    await fs.rm(workspace, { recursive: true, force: true });
  }
});

test("Dora Manager blocks out-of-bound executor writes", async () => {
  const currentExec = process.env.DORA_CODEX_EXECUTABLE;
  const currentRogue = process.env.DORA_FAKE_ROGUE_WRITE;
  const workspace = await fs.mkdtemp(path.join(os.tmpdir(), "dora-executor-boundary-"));
  process.env.DORA_CODEX_EXECUTABLE = fakeExec();
  process.env.DORA_FAKE_ROGUE_WRITE = "1";
  try {
    const report = path.join(workspace, "r.md");
    const ownedFile = path.join(workspace, "src", "socket", "main.ts");
    await fs.writeFile(report, "# report\n");
    await fs.mkdir(path.dirname(ownedFile), { recursive: true });
    await fs.writeFile(ownedFile, "export const before = 1;\n");
    const run = await runExecutorManager({
      workspacePath: workspace,
      artifactsDir: path.join(workspace, ".dora"),
      problem: "fix bug",
      mode: "apply",
      explorerResults: [{ outputPath: report, ownedFiles: ["src/socket/main.ts"] }],
    });
    assert.equal(run.exitCode, 0);
    assert.ok(run.results[0].blockedChangedFiles.includes("rogue.txt"));
    await assert.rejects(fs.access(path.join(workspace, "rogue.txt")));
  } finally {
    process.env.DORA_CODEX_EXECUTABLE = currentExec;
    process.env.DORA_FAKE_ROGUE_WRITE = currentRogue;
    await fs.rm(workspace, { recursive: true, force: true });
  }
});
