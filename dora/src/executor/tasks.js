import { computeWorkerCount } from "../explorer/count.js";

function unique(values) {
  return [...new Set(values)].sort();
}

export function buildExecutorTasks(explorerResults) {
  if (explorerResults.length === 0) {
    return [{ reportPaths: [], ownedFiles: [] }];
  }
  return explorerResults.map((item) => ({
    reportPaths: [item.outputPath],
    ownedFiles: unique(item.ownedFiles || []),
  }));
}

export function maxWorkersForTasks(taskCount, limits) {
  const target = computeWorkerCount(taskCount, limits);
  return Math.max(1, Math.min(taskCount, target));
}

export function initialWorkersForTasks(taskCount, maxWorkers, limits) {
  return Math.max(1, Math.min(taskCount, limits.minCount, maxWorkers));
}
