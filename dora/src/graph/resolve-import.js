import fs from "node:fs";
import path from "node:path";

const TsCandidates = [".ts", ".tsx", ".mts", ".cts"];

function existing(filePath) {
  return fs.existsSync(filePath) && fs.statSync(filePath).isFile();
}

export function resolveImportPath(fromFile, specifier) {
  if (!specifier.startsWith(".") && !specifier.startsWith("/")) {
    return null;
  }
  const absolute = path.resolve(path.dirname(fromFile), specifier);
  if (existing(absolute)) {
    return absolute;
  }
  for (const extension of TsCandidates) {
    const withExt = absolute + extension;
    if (existing(withExt)) {
      return withExt;
    }
  }
  for (const extension of TsCandidates) {
    const indexFile = path.join(absolute, `index${extension}`);
    if (existing(indexFile)) {
      return indexFile;
    }
  }
  return null;
}
