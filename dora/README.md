# Dora

Dora is a Codex plugin and local CLI that runs a deterministic multi-agent pipeline for repository analysis and execution.

It is language-agnostic and works across any programming language by sweeping directory structure and file counts instead of relying on import graph parsing.

## Core Flow

Dora always runs in three phases:

1. Cave Man
   - Performs a full directory sweep.
   - Ranks directories by file density.
   - Produces an ordered candidate file list for parallel processing.
2. Explorer
   - Splits candidates across bounded workers (5 to 15).
   - Runs parallel Codex executions for findings.
   - Emits markdown reports with snippets and file/line references.
3. Executor (Dora Manager)
   - Runs parallel executors under the same worker threshold (5 to 15).
   - Enforces file ownership boundaries per executor.
   - Merges only owned-file changes back to the primary workspace.

## Why Dora Manager Is Safe

Dora Manager prevents executors from stepping on each other:

- Every executor runs in an isolated workspace copy.
- Each executor receives a hard boundary file ownership list.
- Manager snapshots before/after each executor run.
- Out-of-bound file changes are blocked and never merged.
- Merge is conflict-safe and first-writer wins for overlapping merge attempts.

## Debug and Stats

Each run writes:

- `result.json`: full run output
- `stats.json`: machine-readable metrics
- `stats.md`: human-readable metrics

Stats include:

- total Codex agents executed
- phase durations (Cave Man, Explorer, Executor)
- manager telemetry (initial workers, max workers, spawn events, queued tasks)
- per-agent runtime and merge/block counters

## CLI Usage

```bash
# Full pipeline
node ./scripts/dora.js run --request "fix auth race condition" --workspace .

# Force mode
node ./scripts/dora.js run --request "refactor payment flow" --workspace . --mode plan
node ./scripts/dora.js run --request "ship bugfix" --workspace . --mode apply

# Cave Man only (directory sweep)
node ./scripts/dora.js graph --workspace .
```

## Codex Usage

Invoke Dora explicitly:

- `$dora <problem statement>`
- `/dora:run <problem statement>`

Mode behavior:

- Plan chats -> Dora uses `plan` mode.
- Non-plan chats -> Dora uses `apply` mode.

## Install Plugin and Skill (User-local)

```bash
mkdir -p ~/plugins ~/.agents/plugins ~/.codex/skills
ln -sfn /absolute/path/to/dora ~/plugins/dora
ln -sfn /absolute/path/to/dora/skills/dora ~/.codex/skills/dora
```

Marketplace entry (`~/.agents/plugins/marketplace.json`) should include:

```json
{
  "name": "dora",
  "source": { "source": "local", "path": "./plugins/dora" },
  "policy": { "installation": "AVAILABLE", "authentication": "ON_INSTALL" },
  "category": "Coding"
}
```

## Repository

- Remote: `git@github.com:utf94/Dora.git`

## Development

```bash
npm test
```

Tests cover:

- directory sweep and mixed-language detection
- worker threshold and sharding behavior
- executor manager ownership enforcement
- out-of-bound write blocking
- end-to-end pipeline outputs
