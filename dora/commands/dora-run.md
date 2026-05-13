---
description: Run Dora pipeline for the provided request. Uses plan mode in plan chats, apply mode otherwise.
---

# /dora:run

Execute Dora's three-phase pipeline for the current workspace.

## Usage

`/dora:run <problem statement>`

## Command

```bash
node ./scripts/dora.js run --request "$ARGUMENTS" --workspace .
```

## Output

- Directory-sweep artifact file from Cave Man.
- Explorer markdown reports with snippets and file/line references.
- Parallel executor worker outputs in plan or apply mode (managed by Dora Manager).
- Dora Manager keeps executor writes isolated and merges only owned-file changes.
- Stats files (`stats.json`, `stats.md`) including agent count and per-agent duration.
