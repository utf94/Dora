import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

function ignored(name) {
  return name === ".git" || name === "node_modules";
}

async function walk(rootPath, currentPath, state) {
  const entries = await fs.readdir(currentPath, { withFileTypes: true });
  for (const entry of entries) {
    if (ignored(entry.name)) {
      continue;
    }
    const nextPath = path.join(currentPath, entry.name);
    if (entry.isDirectory()) {
      await walk(rootPath, nextPath, state);
      continue;
    }
    const relativePath = path.relative(rootPath, nextPath).replaceAll("\\", "/");
    const content = await fs.readFile(nextPath);
    const digest = createHash("sha1").update(content).digest("hex");
    state.set(relativePath, digest);
  }
}

export async function snapshotWorkspace(rootPath) {
  const state = new Map();
  await walk(rootPath, rootPath, state);
  return state;
}

export function diffSnapshots(before, after) {
  const changedFiles = [];
  const deletedFiles = [];
  for (const [filePath, digest] of after) {
    if (!before.has(filePath) || before.get(filePath) !== digest) {
      changedFiles.push(filePath);
    }
  }
  for (const [filePath] of before) {
    if (!after.has(filePath)) {
      deletedFiles.push(filePath);
    }
  }
  changedFiles.sort();
  deletedFiles.sort();
  return { changedFiles, deletedFiles };
}
