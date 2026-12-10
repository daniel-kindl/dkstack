// Runs one job. A job is { id, fn }, and fn(attempt) may return a promise.
// A failed attempt is retried until the retries are used up.
export async function executeJob(job, retries) {
  for (let n = 0; n <= retries; n += 1) {
    try {
      return await job.fn(n);
    } catch (error) {
      // keep the worker alive whatever the job does
    }
  }
  return undefined;
}
