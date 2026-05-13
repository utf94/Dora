import path from "node:path";

import { DoraConfig } from "../config.js";
import { splitByOwnership, applyOwnedChanges } from "../executor/merge.js";
import { diffSnapshots, snapshotWorkspace } from "../executor/snapshot.js";
import { buildExecutorTasks, maxWorkersForTasks, initialWorkersForTasks } from "../executor/tasks.js";
import { prepareWorkerWorkspace } from "../executor/workspace.js";
import { runExecutorWorker } from "./executor.js";

async function runManagedWorker(input) {
  const workerWorkspacePath = await prepareWorkerWorkspace(input.workspacePath, input.phaseDir, input.workerIndex);
  const before = await snapshotWorkspace(workerWorkspacePath);
  const worker = await runExecutorWorker({
    workspacePath: workerWorkspacePath,
    phaseDir: input.phaseDir,
    problem: input.problem,
    mode: input.mode,
    reportPaths: input.task.reportPaths,
    ownedFiles: input.task.ownedFiles,
    workerIndex: input.workerIndex,
    workerCount: input.maxWorkers,
  });
  const after = await snapshotWorkspace(workerWorkspacePath);
  const diff = diffSnapshots(before, after);
  const owned = splitByOwnership(diff, input.task.ownedFiles);
  const merge = input.mode === "apply" && worker.exitCode === 0
    ? await applyOwnedChanges(input.workspacePath, workerWorkspacePath, owned, input.committedFiles)
    : { mergedFiles: [], skippedFiles: [], deletedFiles: [] };
  return {
    ...worker,
    ownedFiles: input.task.ownedFiles,
    blockedChangedFiles: owned.blockedChangedFiles,
    blockedDeletedFiles: owned.blockedDeletedFiles,
    mergedFiles: merge.mergedFiles,
    mergedDeletedFiles: merge.deletedFiles,
    mergeSkippedFiles: merge.skippedFiles,
  };
}

export async function runExecutorManager({ workspacePath, artifactsDir, problem, mode, explorerResults }) {
  const startedAt = Date.now();
  const phaseDir = path.join(artifactsDir, "executor");
  const tasks = buildExecutorTasks(explorerResults);
  const maxWorkers = maxWorkersForTasks(tasks.length, DoraConfig.subAgents);
  const initialWorkers = initialWorkersForTasks(tasks.length, maxWorkers, DoraConfig.subAgents);
  const committedFiles = new Set();
  const running = new Map();
  const results = [];
  let desiredWorkers = initialWorkers;
  let spawnEvents = 0;
  let nextWorkerIndex = 0;
  let taskIndex = 0;
  const launch = () => {
    if (taskIndex >= tasks.length || running.size >= desiredWorkers) {
      return;
    }
    const workerIndex = nextWorkerIndex;
    nextWorkerIndex += 1;
    const promise = runManagedWorker({
      workspacePath,
      phaseDir,
      problem,
      mode,
      task: tasks[taskIndex],
      taskIndex,
      workerIndex,
      maxWorkers,
      committedFiles,
    }).then((result) => {
      results.push(result);
      running.delete(workerIndex);
    });
    taskIndex += 1;
    running.set(workerIndex, promise);
  };
  while (taskIndex < tasks.length || running.size > 0) {
    while (running.size < desiredWorkers && taskIndex < tasks.length) {
      launch();
    }
    if (taskIndex < tasks.length && desiredWorkers < maxWorkers) {
      desiredWorkers += 1;
      spawnEvents += 1;
      continue;
    }
    if (running.size > 0) {
      await Promise.race(running.values());
    }
  }
  results.sort((left, right) => left.worker - right.worker);
  return {
    mode,
    outputPath: results[0]?.outputPath || "",
    outputPaths: results.map((item) => item.outputPath),
    results,
    durationMs: Date.now() - startedAt,
    exitCode: results.every((item) => item.exitCode === 0) ? 0 : 1,
    manager: { initialWorkers, maxWorkers, spawnEvents, executedWorkers: results.length, queuedTasks: tasks.length },
  };
}
