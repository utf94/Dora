import { relativeTo } from "../io/fs.js";

function socketPriority(filePath) {
  const lower = filePath.toLowerCase();
  if (lower.includes("/socket/")) {
    return 3;
  }
  if (lower.includes("socket")) {
    return 2;
  }
  if (lower.includes("querychat")) {
    return 1;
  }
  return 0;
}

export function findTraversalRoots(workspacePath, files) {
  const scored = files
    .map((filePath) => ({ filePath, score: socketPriority(filePath) }))
    .filter((entry) => entry.score > 0)
    .sort((left, right) => right.score - left.score || left.filePath.localeCompare(right.filePath));
  if (scored.length > 0) {
    return scored.slice(0, 8).map((entry) => entry.filePath);
  }
  return files.slice(0, 8).sort((left, right) => relativeTo(workspacePath, left).localeCompare(relativeTo(workspacePath, right)));
}
