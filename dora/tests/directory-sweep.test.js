import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { buildDirectorySweep } from "../src/caveman/directory-sweep.js";
import { listWorkspaceFiles } from "../src/io/fs.js";

async function seedTree() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "dora-sweep-"));
  await fs.mkdir(path.join(root, "src", "py"), { recursive: true });
  await fs.mkdir(path.join(root, "src", "go"), { recursive: true });
  await fs.writeFile(path.join(root, "src", "py", "a.py"), "print('a')\n");
  await fs.writeFile(path.join(root, "src", "py", "b.py"), "print('b')\n");
  await fs.writeFile(path.join(root, "src", "go", "main.go"), "package main\n");
  await fs.writeFile(path.join(root, "README.md"), "# demo\n");
  return root;
}

test("directory sweep ranks directories and supports mixed languages", async () => {
  const workspace = await seedTree();
  try {
    const files = await listWorkspaceFiles(workspace);
    const sweep = buildDirectorySweep(workspace, files);
    assert.equal(files.length, 4);
    assert.equal(sweep.totalFiles, 4);
    assert.equal(sweep.directories[0].directory, "src");
    assert.equal(sweep.directories[0].fileCount, 3);
    assert.ok(sweep.rankedFiles.length >= 4);
    const topRelative = path.relative(workspace, sweep.rankedFiles[0]).replaceAll("\\", "/");
    assert.ok(topRelative.startsWith("src/"));
  } finally {
    await fs.rm(workspace, { recursive: true, force: true });
  }
});
