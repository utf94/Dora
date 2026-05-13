function normalized(value) {
  return String(value || "").trim().toLowerCase();
}

export function isPlanModeEnv() {
  const values = [
    process.env.CODEX_COLLABORATION_MODE,
    process.env.COLLABORATION_MODE,
    process.env.CODEX_MODE,
  ];
  return values.map(normalized).some((value) => value === "plan" || value === "plan mode");
}

export function resolveRunMode(requestedMode) {
  const mode = normalized(requestedMode);
  if (mode === "plan" || mode === "apply") {
    return mode;
  }
  return isPlanModeEnv() ? "plan" : "apply";
}
