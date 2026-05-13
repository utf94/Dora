import path from "node:path";

import { ensureDir, relativeTo } from "../io/fs.js";
import { runCodexExec } from "../codex/run-exec.js";

function executorPrompt(problem, mode, workspacePath, reportPaths, ownedFiles, workerIndex, workerCount) {
  const refs = reportPaths.map((filePath) => `- ${relativeTo(workspacePath, filePath)}`);
  const ownedRefs = ownedFiles.map((filePath) => `- ${filePath}`);
  const intent = mode === "plan" ? "Create implementation plan only. Do not edit files." : "Implement code changes for assigned reports only.";
  return [
    `Problem: ${problem}`,
    `Executor worker: ${workerIndex + 1}/${workerCount}`,
    intent,
    "Do not modify files outside the hard boundary list.",
    "Assigned explorer reports:",
    ...(refs.length > 0 ? refs : ["- no reports assigned"]),
    "Owned files (hard boundary):",
    ...(ownedRefs.length > 0 ? ownedRefs : ["- no owned files"]),
  ].join("\n");
}

export async function runExecutorWorker(input) {
  await ensureDir(input.phaseDir);
  const outputPath = path.join(input.phaseDir, `worker-${String(input.workerIndex + 1).padStart(2, "0")}.md`);
  const result = await runCodexExec({
    workspacePath: input.workspacePath,
    outputPath,
    sandbox: input.mode === "plan" ? "read-only" : "workspace-write",
    prompt: executorPrompt(
      input.problem,
      input.mode,
      input.workspacePath,
      input.reportPaths,
      input.ownedFiles,
      input.workerIndex,
      input.workerCount,
    ),
  });
  return {
    worker: input.workerIndex + 1,
    reportCount: input.reportPaths.length,
    ownedFileCount: input.ownedFiles.length,
    outputPath,
    command: result.command,
    durationMs: result.durationMs,
    exitCode: result.code,
  };
}
