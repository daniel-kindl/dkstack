/**
 * Create an in-memory database. Rows are plain objects.
 * @param {{invoices?: object[], sessions?: object[]}} seed
 */
export function createDb(seed = {}) {
  return {
    invoices: seed.invoices ?? [],
    sessions: seed.sessions ?? [],
  };
}
