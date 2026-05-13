import path from "node:path";

import { DoraConfig } from "../config.js";
import { ensureDir, relativeTo } from "../io/fs.js";
import { computeWorkerCount } from "../explorer/count.js";
import { shardFiles } from "../explorer/shard.js";
import { assignModels } from "../explorer/models.js";
import { runCodexExec } from "../codex/run-exec.js";

function workerPrompt(problem, workspacePath, files) {
  const relativeFiles = files.map((filePath) => `- ${relativeTo(workspacePath, filePath)}`);
  return [
    `Problem: ${problem}`,
    "Analyze only assigned files and produce markdown.",
    "Include code snippets and exact file:line references.",
    "Report root-cause findings, risks, and suggested edits.",
    "Assigned files:",
    ...relativeFiles,
  ].join("\n");
}

async function runWorker(input) {
  const outputPath = path.join(input.phaseDir, `worker-${String(input.workerIndex + 1).padStart(2, "0")}.md`);
  const result = await runCodexExec({
    workspacePath: input.workspacePath,
    outputPath,
    sandbox: "workspace-write",
    model: input.model,
    prompt: workerPrompt(input.problem, input.workspacePath, input.files),
  });
  return {
    worker: input.workerIndex + 1,
    model: input.model,
    fileCount: input.files.length,
    ownedFiles: input.files.map((filePath) => relativeTo(input.workspacePath, filePath)),
    outputPath,
    command: result.command,
    durationMs: result.durationMs,
    exitCode: result.code,
  };
}

export async function runExplorer({ workspacePath, artifactsDir, problem, candidateFiles }) {
  const startedAt = Date.now();
  const phaseDir = path.join(artifactsDir, "explorer");
  await ensureDir(phaseDir);
  const workerCount = computeWorkerCount(candidateFiles.length, DoraConfig.subAgents);
  const shards = shardFiles(candidateFiles, workerCount);
  const models = assignModels(shards.length, DoraConfig.models.explorerWeightedPool);
  const workers = shards.map((files, workerIndex) =>
    runWorker({
      workspacePath,
      phaseDir,
      problem,
      files,
      workerIndex,
      model: models[workerIndex],
    }),
  );
  const results = await Promise.all(workers);
  const outputPaths = results.map((item) => item.outputPath);
  return {
    workerCount: shards.length,
    shards,
    models,
    outputPaths,
    results,
    phaseDurationMs: Date.now() - startedAt,
  };
}
