import assert from "node:assert/strict";
import test from "node:test";

import { computeWorkerCount } from "../src/explorer/count.js";
import { shardFiles } from "../src/explorer/shard.js";
import { assignModels } from "../src/explorer/models.js";

test("computeWorkerCount clamps between min and max", () => {
  const limits = { minCount: 5, maxCount: 15 };
  assert.equal(computeWorkerCount(1, limits), 5);
  assert.equal(computeWorkerCount(100, limits), 7);
  assert.equal(computeWorkerCount(1000, limits), 15);
});

test("shardFiles distributes files across workers", () => {
  const files = Array.from({ length: 11 }, (_, index) => `f-${index}`);
  const shards = shardFiles(files, 5);
  assert.equal(shards.length, 5);
  assert.equal(shards[0].length, 3);
  assert.equal(shards[4].length, 2);
});

test("assignModels follows weighted pool order deterministically", () => {
  const weightedPool = [
    { model: "gpt-5.3-codex", weight: 2 },
    { model: "gpt-5.4-mini", weight: 1 },
  ];
  const models = assignModels(6, weightedPool);
  assert.deepEqual(models, [
    "gpt-5.3-codex",
    "gpt-5.3-codex",
    "gpt-5.4-mini",
    "gpt-5.3-codex",
    "gpt-5.3-codex",
    "gpt-5.4-mini",
  ]);
});
