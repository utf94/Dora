import fs from "node:fs/promises";

import { parseImportSpecifiers } from "./parse-imports.js";
import { resolveImportPath } from "./resolve-import.js";

function collectReachable(roots, adjacency) {
  const visited = new Set();
  const queue = [...roots];
  while (queue.length > 0) {
    const filePath = queue.shift();
    if (visited.has(filePath)) {
      continue;
    }
    visited.add(filePath);
    for (const next of adjacency.get(filePath) || []) {
      if (!visited.has(next)) {
        queue.push(next);
      }
    }
  }
  return visited;
}

export async function buildImportGraph(files, roots) {
  const adjacency = new Map();
  const importSites = [];
  const fileSet = new Set(files);
  for (const filePath of files) {
    const source = await fs.readFile(filePath, "utf8");
    const imports = parseImportSpecifiers(source);
    const edges = [];
    for (const item of imports) {
      const resolved = resolveImportPath(filePath, item.specifier);
      if (resolved && fileSet.has(resolved)) {
        edges.push(resolved);
        importSites.push({ from: filePath, to: resolved, line: item.line, specifier: item.specifier });
      }
    }
    adjacency.set(filePath, edges);
  }
  const reachable = collectReachable(roots, adjacency);
  return {
    roots,
    nodes: files,
    edges: importSites,
    reachable: [...reachable],
  };
}
