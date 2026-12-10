import { findUser } from "./users.mjs";
import { verifyPassword } from "./password.mjs";
import { createSession } from "./session.mjs";
import { isBlocked, recordAttempt } from "./ratelimit.mjs";

// Result: { ok: true, user, token, expiresAt }
//      or { ok: false, error: "missing_fields" | "invalid_credentials" | "account_disabled"
//                              | "too_many_attempts" }
export function login({ username, password, ip }) {
  if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
    return { ok: false, error: "missing_fields" };
  }
  if (isBlocked(username, ip)) {
    return { ok: false, error: "too_many_attempts" };
  }
  recordAttempt(username, ip);
  const user = findUser(username);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { ok: false, error: "invalid_credentials" };
  }
  if (user.disabled) {
    return { ok: false, error: "account_disabled" };
  }
  const { token, expiresAt } = createSession(user.username);
  return { ok: true, user: { username: user.username }, token, expiresAt };
}
