import path from "node:path";

import { resolveRunMode } from "./mode.js";
import { runGraphOnly, runDoraPipeline } from "./run-pipeline.js";

function usage() {
  return [
    "Dora CLI",
    "  dora run --request \"<problem>\" [--workspace <path>] [--mode plan|apply]",
    "  dora graph [--workspace <path>]",
  ].join("\n");
}

function parseArgs(argv) {
  const options = { workspace: process.cwd(), mode: "", request: "" };
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--workspace") {
      options.workspace = argv[i + 1] || options.workspace;
      i += 1;
      continue;
    }
    if (arg === "--mode") {
      options.mode = argv[i + 1] || "";
      i += 1;
      continue;
    }
    if (arg === "--request") {
      options.request = argv[i + 1] || "";
      i += 1;
      continue;
    }
    if (arg === "-h" || arg === "--help") {
      options.help = true;
      continue;
    }
    positional.push(arg);
  }
  return { positional, options };
}

function printResult(payload) {
  process.stdout.write(JSON.stringify(payload, null, 2) + "\n");
}

export async function runCli(argv) {
  const { positional, options } = parseArgs(argv);
  const command = positional[0];
  if (!command || options.help) {
    process.stdout.write(usage() + "\n");
    return;
  }
  const workspacePath = path.resolve(options.workspace);
  if (command === "graph") {
    printResult(await runGraphOnly(workspacePath));
    return;
  }
  if (command === "run") {
    if (!options.request.trim()) {
      throw new Error("Missing --request.\n\n" + usage());
    }
    const mode = resolveRunMode(options.mode);
    const payload = await runDoraPipeline({
      workspacePath,
      problem: options.request,
      mode,
    });
    printResult(payload);
    return;
  }
  throw new Error(`Unknown command: ${command}\n\n${usage()}`);
}
