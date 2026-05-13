---
name: dora
description: Run Dora's fixed Cave Man -> Explorer -> Executor pipeline when the user explicitly invokes $dora; works across any language by directory/file sweep.
---

# Dora

Use this skill only on explicit Dora invocation (`$dora` or `/dora:run`).

## Behavior

1. Determine mode:
   - If current chat context is plan mode, use `plan`.
   - Else use `apply`.
2. Run Dora CLI:

```bash
node ./scripts/dora.js run --request "$ARGUMENTS" --workspace . --mode <plan|apply>
```

3. Report:
   - Cave Man directory-sweep artifact path.
   - Explorer markdown artifact paths.
   - Executor output path and mode used.
   - Stats artifacts: `stats.json` and `stats.md` with per-agent durations and counts.

## Notes

- Dora always runs phases in order: Cave Man -> Explorer -> Executor.
- Cave Man is language-agnostic and uses directory/file-count sweep.
- Explorer worker count is auto-computed from repository file tree size and clamped to 5..15.
- Executor is parallelized and managed by Dora Manager using the same 5..15 worker threshold and dynamic spawn-up when queue backlog exists.
- Dora Manager enforces executor file ownership and only merges owned-file edits back to the main workspace.
