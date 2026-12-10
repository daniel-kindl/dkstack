import { now } from "../clock.mjs";
import { normalizeUsername } from "./users.mjs";

export const MAX_FAILURES = 5;
export const WINDOW_MS = 15 * 60 * 1000;

const failures = new Map();
let lastSweep = 0;

function keyFor(username, ip) {
  return `${normalizeUsername(username)}\n${ip}`;
}

function recent(key, at) {
  const list = failures.get(key);
  if (!list) {
    return [];
  }
  const fresh = list.filter((time) => at - time < WINDOW_MS);
  if (fresh.length === 0) {
    failures.delete(key);
  } else if (fresh.length !== list.length) {
    failures.set(key, fresh);
  }
  return fresh;
}

function sweep(at) {
  if (at - lastSweep < WINDOW_MS && at >= lastSweep) {
    return;
  }
  lastSweep = at;
  for (const key of [...failures.keys()]) {
    recent(key, at);
  }
}

export function isBlocked(username, ip) {
  const at = now();
  sweep(at);
  return recent(keyFor(username, ip), at).length >= MAX_FAILURES;
}

export function recordFailure(username, ip) {
  const at = now();
  const key = keyFor(username, ip);
  const list = recent(key, at);
  list.push(at);
  failures.set(key, list);
}

export function recordSuccess(username, ip) {
  failures.delete(keyFor(username, ip));
}
