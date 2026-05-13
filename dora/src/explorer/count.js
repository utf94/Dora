function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function computeWorkerCount(fileCount, limits) {
  const base = Math.ceil(fileCount / 40) + 4;
  return clamp(base, limits.minCount, limits.maxCount);
}
