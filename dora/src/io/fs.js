import fs from "node:fs/promises";
import path from "node:path";

const TsExtensions = [".ts", ".tsx", ".mts", ".cts"];
const IgnoreDirectories = new Set([".git", ".dora", "node_modules", "dist", "build", "coverage", ".next", ".cache"]);
const IgnoreExtensions = new Set([".png", ".jpg", ".jpeg", ".gif", ".ico", ".pdf", ".zip", ".tar", ".gz", ".mp4", ".mov", ".mp3", ".wav", ".lock"]);

function hasIgnoredExtension(name) {
  const extension = path.extname(name).toLowerCase();
  return IgnoreExtensions.has(extension);
}

async function walk(current, files, selectFile) {
  const entries = await fs.readdir(current, { withFileTypes: true });
  for (const entry of entries) {
    if (IgnoreDirectories.has(entry.name)) {
      continue;
    }
    const next = path.join(current, entry.name);
    if (entry.isDirectory()) {
      await walk(next, files, selectFile);
      continue;
    }
    if (selectFile(entry.name, next)) {
      files.push(next);
    }
  }
}

export async function listTypeScriptFiles(rootPath) {
  const files = [];
  await walk(rootPath, files, (name) => TsExtensions.some((ext) => name.endsWith(ext)));
  files.sort();
  return files;
}

export async function listWorkspaceFiles(rootPath) {
  const files = [];
  await walk(rootPath, files, (name) => !hasIgnoredExtension(name));
  files.sort();
  return files;
}

export async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

export function relativeTo(rootPath, filePath) {
  return path.relative(rootPath, filePath).replaceAll("\\", "/");
}
