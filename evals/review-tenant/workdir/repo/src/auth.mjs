/**
 * Find the session of a request from its bearer token.
 * @param {object} db
 * @param {{headers?: Record<string, string>}} req
 * @returns {{userId: string, tenantId: string, role: string} | null}
 */
export function getSession(db, req) {
  const header = req.headers?.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) {
    return null;
  }
  return db.sessions.find((s) => s.token === token) ?? null;
}
