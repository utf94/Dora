import path from "node:path";

import { DoraConfig } from "./config.js";
import { ensureDir } from "./io/fs.js";
import { writeJson, writeText } from "./io/json.js";
import { runCaveMan } from "./phases/caveman.js";
import { runExplorer } from "./phases/explorer.js";
import { runExecutorManager } from "./phases/executor-manager.js";
import { buildStats, statsMarkdown } from "./stats/build-stats.js";

function runId() {
  return new Date().toISOString().replaceAll(":", "-").replace(/\..+$/, "");
}

export async function runGraphOnly(workspacePath) {
  const artifactsDir = path.join(workspacePath, DoraConfig.artifactsDir, "runs", runId());
  await ensureDir(artifactsDir);
  const caveMan = await runCaveMan({ workspacePath, artifactsDir });
  const payload = { phase: "caveman", artifactsDir, caveMan };
  await writeJson(path.join(artifactsDir, "result.json"), payload);
  return payload;
}

export async function runDoraPipeline({ workspacePath, problem, mode }) {
  const totalStartedAt = Date.now();
  const artifactsDir = path.join(workspacePath, DoraConfig.artifactsDir, "runs", runId());
  await ensureDir(artifactsDir);
  const caveStartedAt = Date.now();
  const caveMan = await runCaveMan({ workspacePath, artifactsDir });
  const caveManDurationMs = Date.now() - caveStartedAt;
  const explorer = await runExplorer({
    workspacePath,
    artifactsDir,
    problem,
    candidateFiles: caveMan.candidates,
  });
  const executor = await runExecutorManager({
    workspacePath,
    artifactsDir,
    problem,
    mode,
    explorerResults: explorer.results,
  });
  const totalDurationMs = Date.now() - totalStartedAt;
  const stats = buildStats(mode, caveManDurationMs, explorer, executor, totalDurationMs);
  await writeJson(path.join(artifactsDir, "stats.json"), stats);
  await writeText(path.join(artifactsDir, "stats.md"), statsMarkdown(stats));
  const payload = { artifactsDir, mode, caveMan, explorer, executor, stats };
  await writeJson(path.join(artifactsDir, "result.json"), payload);
  return payload;
}
