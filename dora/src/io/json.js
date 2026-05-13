import fs from "node:fs/promises";

export async function writeJson(filePath, payload) {
  const text = JSON.stringify(payload, null, 2) + "\n";
  await fs.writeFile(filePath, text, "utf8");
}

export async function readText(filePath) {
  return fs.readFile(filePath, "utf8");
}

export async function writeText(filePath, content) {
  await fs.writeFile(filePath, content, "utf8");
}
