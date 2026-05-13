import path from "node:path";

import { relativeTo } from "../io/fs.js";

function addDirectoryCount(counts, directory) {
  counts.set(directory, (counts.get(directory) || 0) + 1);
}

function applyAncestors(counts, relativeFile) {
  const directory = path.dirname(relativeFile);
  if (directory === ".") {
    addDirectoryCount(counts, ".");
    return;
  }
  const segments = directory.split("/");
  for (let index = 1; index <= segments.length; index += 1) {
    addDirectoryCount(counts, segments.slice(0, index).join("/"));
  }
}

function rankedDirectories(counts) {
  return [...counts.entries()]
    .map(([directory, fileCount]) => ({ directory, fileCount }))
    .sort((left, right) => right.fileCount - left.fileCount || left.directory.localeCompare(right.directory));
}

export function buildDirectorySweep(workspacePath, files) {
  const counts = new Map();
  const relativeFiles = files.map((filePath) => relativeTo(workspacePath, filePath));
  for (const relativeFile of relativeFiles) {
    applyAncestors(counts, relativeFile);
  }
  const directories = rankedDirectories(counts);
  const relativeToAbsolute = new Map(relativeFiles.map((filePath, index) => [filePath, files[index]]));
  const rankedFiles = relativeFiles
    .map((filePath) => ({ filePath, count: counts.get(path.dirname(filePath)) || counts.get(".") || 0 }))
    .sort((left, right) => right.count - left.count || left.filePath.localeCompare(right.filePath))
    .map((item) => relativeToAbsolute.get(item.filePath))
    .filter(Boolean);
  return {
    totalFiles: files.length,
    directories,
    rankedFiles,
  };
}
