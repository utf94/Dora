import { DoraConfig } from "../config.js";

export function buildStats(mode, caveManDurationMs, explorer, executor, totalDurationMs) {
  const explorerAgents = explorer.results.map((item) => ({
    name: `explorer-${item.worker}`,
    role: "explorer",
    model: item.model,
    fileCount: item.fileCount,
    durationMs: item.durationMs,
    exitCode: item.exitCode,
  }));
  const executorAgents = executor.results.map((item) => ({
    name: `executor-${item.worker}`,
    role: "executor",
    model: DoraConfig.executor.model,
    fileCount: item.ownedFileCount,
    durationMs: item.durationMs,
    exitCode: item.exitCode,
    blockedChangedCount: item.blockedChangedFiles.length,
    blockedDeletedCount: item.blockedDeletedFiles.length,
    mergedCount: item.mergedFiles.length,
    skippedCount: item.mergeSkippedFiles.length,
  }));
  return {
    mode,
    codexAgentsExecuted: explorerAgents.length + executorAgents.length,
    totalDurationMs,
    phaseDurationMs: {
      caveMan: caveManDurationMs,
      explorer: explorer.phaseDurationMs,
      executor: executor.durationMs,
    },
    executorManager: executor.manager,
    agents: [...explorerAgents, ...executorAgents],
  };
}

export function statsMarkdown(stats) {
  const lines = [
    "# Dora Stats",
    `- mode: ${stats.mode}`,
    `- codex_agents_executed: ${stats.codexAgentsExecuted}`,
    `- total_duration_ms: ${stats.totalDurationMs}`,
    "## Executor Manager",
    `- initial_workers: ${stats.executorManager.initialWorkers}`,
    `- max_workers: ${stats.executorManager.maxWorkers}`,
    `- spawn_events: ${stats.executorManager.spawnEvents}`,
    `- executed_workers: ${stats.executorManager.executedWorkers}`,
    `- queued_tasks: ${stats.executorManager.queuedTasks}`,
    "## Phase Durations",
    `- cave_man_ms: ${stats.phaseDurationMs.caveMan}`,
    `- explorer_ms: ${stats.phaseDurationMs.explorer}`,
    `- executor_ms: ${stats.phaseDurationMs.executor}`,
    "## Agents",
  ];
  for (const agent of stats.agents) {
    lines.push(`- ${agent.name}: role=${agent.role} model=${agent.model} files=${agent.fileCount} duration_ms=${agent.durationMs} exit_code=${agent.exitCode} blocked=${agent.blockedChangedCount || 0}/${agent.blockedDeletedCount || 0} merged=${agent.mergedCount || 0} skipped=${agent.skippedCount || 0}`);
  }
  return lines.join("\n") + "\n";
}
