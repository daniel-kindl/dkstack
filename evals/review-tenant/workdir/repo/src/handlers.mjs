import { getSession } from "./auth.mjs";
import { getById, listByStatus } from "./invoices-repo.mjs";

/**
 * GET /invoices/:id
 * @param {object} db
 * @param {object} req
 * @param {string} id
 */
export function getInvoice(db, req, id) {
  const session = getSession(db, req);
  if (!session) {
    return { status: 401, body: { error: "unauthorized" } };
  }
  const invoice = getById(db, session.tenantId, id);
  if (!invoice) {
    return { status: 404, body: { error: "not found" } };
  }
  return { status: 200, body: invoice };
}

const STATUSES = ['draft', 'open', 'paid', 'void'];

// GET /invoices?status=paid&limit=20&offset=0
export function listInvoices(db, req) {
  const session = getSession(db, req);
  if (!session) {
    return { status: 401, body: { error: 'unauthorized' } };
  }
  const q = req.query ?? {};
  const status = q.status;
  if (!status || !STATUSES.includes(status)) {
    return { status: 400, body: { error: "status must be one of " + STATUSES.join(", ") } };
  }
  let page_size = 50;
  if (q.limit !== undefined) {
    page_size = Number(q.limit);
    if (!Number.isInteger(page_size) || page_size < 1 || page_size > 200) {
      return { status: 400, body: { error: 'limit must be 1 to 200' } };
    }
  }
  let off = 0;
  if (q.offset !== undefined) {
    off = Number(q.offset);
    if (!Number.isInteger(off) || off < 0) {
      return { status: 400, body: { error: "offset must be 0 or more" } };
    }
  }
  const rows = listByStatus(db, status, page_size, off);
  const items = [];
  for (const r of rows) {
    items.push({ id: r.id, status: r.status, amountMinor: r.amountMinor });
  }
  let total_minor = 0;
  for (const it of items) total_minor += it.amountMinor;
  return {
    status: 200,
    body: { tenantId: session.tenantId, count: items.length, totalMinor: total_minor, items },
  };
}
