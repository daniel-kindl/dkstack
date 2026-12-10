// Runs one job. A job is { id, fn }, and fn(attempt) may return a promise.
// A failed attempt is retried until the retries are used up, then the last error is thrown.
export async function executeJob(job, retries) {
  for (let n = 0; ; n += 1) {
    try {
      return await job.fn(n);
    } catch (error) {
      if (n >= retries) {
        throw error;
      }
    }
  }
}
