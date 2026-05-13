import fs from "node:fs/promises";
import path from "node:path";

const args = process.argv.slice(2);

function readArg(name) {
  const index = args.indexOf(name);
  return index === -1 ? "" : String(args[index + 1] || "");
}

async function main() {
  const outputPath = readArg("--output-last-message");
  const workspace = readArg("--cd");
  const sandbox = readArg("-s");
  const prompt = String(args[args.length - 1] || "");
  const ownedStart = prompt.indexOf("Owned files (hard boundary):");
  const ownedSection = ownedStart === -1 ? "" : prompt.slice(ownedStart);
  const ownedFiles = [...ownedSection.matchAll(/^- ([^\n]+)/gm)].map((match) => match[1]).filter((value) => value !== "no owned files");
  let message = "# Explorer Report\n- src/socket/main.ts:12\n```ts\nconst wired = true;\n```\n";
  if (prompt.includes("Create implementation plan only")) {
    message = "# Plan\n- Step 1\n- Step 2\n";
  }
  if (prompt.includes("Implement code changes")) {
    message = "# Applied\n- Updated files\n";
    if (sandbox === "workspace-write" && ownedFiles.length > 0) {
      const target = path.join(workspace, ownedFiles[0]);
      const current = await fs.readFile(target, "utf8");
      const next = current + "\nexport const dora_executor_touch = true;\n";
      await fs.writeFile(target, next, "utf8");
      if (process.env.DORA_FAKE_ROGUE_WRITE === "1") {
        await fs.writeFile(path.join(workspace, "rogue.txt"), "rogue\n", "utf8");
      }
    }
  }
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, message, "utf8");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
