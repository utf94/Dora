import { spawn } from "node:child_process";

function commandAndBaseArgs() {
  const raw = process.env.DORA_CODEX_EXECUTABLE || "codex";
  const parts = raw.split(" ").filter(Boolean);
  if (parts.length === 0) {
    return { command: "codex", baseArgs: [] };
  }
  return { command: parts[0], baseArgs: parts.slice(1) };
}

function buildArgs(input) {
  const args = [
    ...input.baseArgs,
    "exec",
    "--ephemeral",
    "--skip-git-repo-check",
    "--cd",
    input.workspacePath,
    "--output-last-message",
    input.outputPath,
    "-s",
    input.sandbox,
  ];
  if (input.model) {
    args.push("-m", input.model);
  }
  args.push(input.prompt);
  return args;
}

export async function runCodexExec(input) {
  const execConfig = commandAndBaseArgs();
  const args = buildArgs({ ...input, ...execConfig });
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const child = spawn(execConfig.command, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });
    child.on("error", reject);
    child.on("close", (code) => {
      resolve({
        code: code ?? 1,
        durationMs: Date.now() - startedAt,
        stdout,
        stderr,
        command: [execConfig.command, ...args].join(" "),
      });
    });
  });
}
