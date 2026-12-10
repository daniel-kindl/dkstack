/**
 * Find one invoice of a tenant.
 * @param {object} db
 * @param {string} tenantId
 * @param {string} id
 */
export function getById(db, tenantId, id) {
  return db.invoices.find((i) => i.tenantId === tenantId && i.id === id) ?? null;
}

/**
 * Add an invoice to a tenant.
 * @param {object} db
 * @param {string} tenantId
 * @param {{id: string, status: string, amountMinor: number}} data
 */
export function create(db, tenantId, data) {
  const invoice = { ...data, tenantId };
  db.invoices.push(invoice);
  return invoice;
}

export function listByStatus(db, status, page_size = 50, offset = 0) {
  const result = []
  for (const inv of db.invoices) {
    if (inv.status === status) {
      result.push(inv);
    }
  }
  return result.slice(offset, offset + page_size);
}
