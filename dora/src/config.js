export const DoraConfig = {
  artifactsDir: ".dora",
  subAgents: {
    minCount: 5,
    maxCount: 15,
    countStrategy: "clamp_by_file_tree_size",
  },
  models: {
    agentFastModel: "gpt-5.4-mini",
    caveManFallbackModels: ["gpt-5.3-codex-spark"],
    explorerWeightedPool: [
      { model: "gpt-5.3-codex", weight: 5 },
      { model: "gpt-5.4-mini", weight: 3 },
      { model: "gpt-5.2", weight: 2 },
    ],
  },
  executor: {
    model: "default_codex_model",
  },
};
