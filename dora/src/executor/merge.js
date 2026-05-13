import fs from "node:fs/promises";
import path from "node:path";

import { ensureDir } from "../io/fs.js";

function belongsToOwner(filePath, ownedFiles) {
  return ownedFiles.has(filePath);
}

export function splitByOwnership(diff, ownedFiles) {
  const owned = new Set(ownedFiles);
  const allowedChangedFiles = diff.changedFiles.filter((filePath) => belongsToOwner(filePath, owned));
  const blockedChangedFiles = diff.changedFiles.filter((filePath) => !belongsToOwner(filePath, owned));
  const allowedDeletedFiles = diff.deletedFiles.filter((filePath) => belongsToOwner(filePath, owned));
  const blockedDeletedFiles = diff.deletedFiles.filter((filePath) => !belongsToOwner(filePath, owned));
  return {
    allowedChangedFiles,
    blockedChangedFiles,
    allowedDeletedFiles,
    blockedDeletedFiles,
  };
}

export async function applyOwnedChanges(mainWorkspacePath, workerWorkspacePath, allowed, committedFiles) {
  const mergedFiles = [];
  const skippedFiles = [];
  const deletedFiles = [];
  for (const filePath of allowed.allowedChangedFiles) {
    if (committedFiles.has(filePath)) {
      skippedFiles.push(filePath);
      continue;
    }
    const sourcePath = path.join(workerWorkspacePath, filePath);
    const targetPath = path.join(mainWorkspacePath, filePath);
    await ensureDir(path.dirname(targetPath));
    await fs.copyFile(sourcePath, targetPath);
    committedFiles.add(filePath);
    mergedFiles.push(filePath);
  }
  for (const filePath of allowed.allowedDeletedFiles) {
    if (committedFiles.has(filePath)) {
      skippedFiles.push(filePath);
      continue;
    }
    const targetPath = path.join(mainWorkspacePath, filePath);
    await fs.rm(targetPath, { force: true });
    committedFiles.add(filePath);
    deletedFiles.push(filePath);
  }
  return { mergedFiles, skippedFiles, deletedFiles };
}
