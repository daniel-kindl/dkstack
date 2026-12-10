import { now } from "../clock.mjs";
import { normalizeUsername } from "./users.mjs";

export const MAX_FAILURES = 5;
export const WINDOW_MS = 15 * 60 * 1000;

const failures = new Map();

function keyFor(username, ip) {
  return `${normalizeUsername(username)}\n${ip}`;
}

function recent(key, at) {
  return (failures.get(key) ?? []).filter((time) => at - time < WINDOW_MS);
}

export function isBlocked(username, ip) {
  return recent(keyFor(username, ip), now()).length >= MAX_FAILURES;
}

export function recordFailure(username, ip) {
  const at = now();
  const key = keyFor(username, ip);
  failures.set(key, [...recent(key, at), at]);
}

export function recordSuccess(username, ip) {
  failures.delete(keyFor(username, ip));
}
