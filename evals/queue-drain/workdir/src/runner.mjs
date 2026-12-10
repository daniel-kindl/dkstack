// Runs one job. A job is { id, fn }, and fn(attempt) may return a promise.
// A failed attempt is retried until the retries are used up, then the last error is thrown.
export function executeJob(job, retries) {
  const attempt = (n) =>
    Promise.resolve(job.fn(n)).catch((error) => {
      if (n < retries) {
        return attempt(n + 1);
      }
      throw error;
    });
  return attempt(0);
}
