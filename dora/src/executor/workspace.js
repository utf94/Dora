import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";

import { ensureDir } from "../io/fs.js";

function poolDir(phaseDir) {
  const digest = createHash("sha1").update(phaseDir).digest("hex").slice(0, 12);
  return path.join(os.tmpdir(), "dora-executor-workspaces", digest);
}

export function workerWorkspacePath(phaseDir, workerIndex) {
  const name = `worker-${String(workerIndex + 1).padStart(2, "0")}`;
  return path.join(poolDir(phaseDir), name);
}

export async function prepareWorkerWorkspace(mainWorkspacePath, phaseDir, workerIndex) {
  const workerPath = workerWorkspacePath(phaseDir, workerIndex);
  await fs.rm(workerPath, { recursive: true, force: true });
  await ensureDir(path.dirname(workerPath));
  await fs.cp(mainWorkspacePath, workerPath, { recursive: true, force: true });
  return workerPath;
}
