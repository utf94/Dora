export function shardFiles(files, workerCount) {
  const shards = Array.from({ length: workerCount }, () => []);
  for (let index = 0; index < files.length; index += 1) {
    shards[index % workerCount].push(files[index]);
  }
  return shards.filter((shard) => shard.length > 0);
}
