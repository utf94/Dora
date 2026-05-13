function expandedPool(weightedPool) {
  const expanded = [];
  for (const entry of weightedPool) {
    for (let i = 0; i < entry.weight; i += 1) {
      expanded.push(entry.model);
    }
  }
  return expanded.length > 0 ? expanded : ["gpt-5.3-codex"];
}

export function assignModels(workerCount, weightedPool) {
  const pool = expandedPool(weightedPool);
  const models = [];
  for (let index = 0; index < workerCount; index += 1) {
    models.push(pool[index % pool.length]);
  }
  return models;
}
