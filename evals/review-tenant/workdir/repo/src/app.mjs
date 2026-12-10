import { getInvoice, listInvoices } from "./handlers.mjs";

/**
 * Route a request to a response object.
 * @param {object} db
 * @param {{method: string, path: string, headers?: object}} req
 */
export function route(db, req) {
  if (req.method === "GET" && req.path === "/invoices") {
    return listInvoices(db, req);
  }
  if (req.method === "GET" && req.path.startsWith("/invoices/")) {
    return getInvoice(db, req, req.path.slice("/invoices/".length));
  }
  return { status: 404, body: { error: "not found" } };
}
