import path from "node:path";

import { buildDirectorySweep } from "../caveman/directory-sweep.js";
import { listWorkspaceFiles, ensureDir } from "../io/fs.js";
import { writeJson, writeText } from "../io/json.js";

function summaryLines(sweep) {
  const topDirectories = sweep.directories.slice(0, 12).map((item) => `- ${item.directory}: ${item.fileCount}`);
  return [
    "# Cave Man Result",
    "- mode: directory_sweep",
    `- total_files: ${sweep.totalFiles}`,
    `- total_directories: ${sweep.directories.length}`,
    "## Top Directories By File Count",
    ...(topDirectories.length > 0 ? topDirectories : ["- no files found"]),
  ];
}

export async function runCaveMan({ workspacePath, artifactsDir }) {
  const files = await listWorkspaceFiles(workspacePath);
  const sweep = buildDirectorySweep(workspacePath, files);
  const caveDir = path.join(artifactsDir, "caveman");
  await ensureDir(caveDir);
  const sweepPath = path.join(caveDir, "directory-sweep.json");
  const summaryPath = path.join(caveDir, "summary.md");
  await writeJson(sweepPath, sweep);
  await writeText(summaryPath, summaryLines(sweep).join("\n") + "\n");
  const candidates = sweep.rankedFiles.length > 0 ? sweep.rankedFiles : files;
  return {
    files,
    candidates,
    sweepPath,
    graphPath: sweepPath,
    summaryPath,
    directories: sweep.directories,
  };
}
