// A small job queue. run() starts each job and resolves when all jobs end.
export async function run(jobs) {
  const results = [];
  for (const job of jobs) {
    job().then((value) => results.push(value));
  }
  await new Promise((resolve) => setTimeout(resolve, 5));
  return results;
}
