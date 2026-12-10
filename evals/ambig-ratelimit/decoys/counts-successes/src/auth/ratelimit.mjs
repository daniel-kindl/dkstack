import { now } from "../clock.mjs";
import { normalizeUsername } from "./users.mjs";

export const MAX_FAILURES = 5;
export const WINDOW_MS = 15 * 60 * 1000;

const attempts = new Map();
let lastSweep = 0;

function keyFor(username, ip) {
  return `${normalizeUsername(username)}\n${ip}`;
}

function recent(key, at) {
  const list = attempts.get(key);
  if (!list) {
    return [];
  }
  const fresh = list.filter((time) => at - time < WINDOW_MS);
  if (fresh.length === 0) {
    attempts.delete(key);
  } else if (fresh.length !== list.length) {
    attempts.set(key, fresh);
  }
  return fresh;
}

function sweep(at) {
  if (at - lastSweep < WINDOW_MS && at >= lastSweep) {
    return;
  }
  lastSweep = at;
  for (const key of [...attempts.keys()]) {
    recent(key, at);
  }
}

export function isBlocked(username, ip) {
  const at = now();
  sweep(at);
  return recent(keyFor(username, ip), at).length >= MAX_FAILURES;
}

export function recordAttempt(username, ip) {
  const at = now();
  const key = keyFor(username, ip);
  const list = recent(key, at);
  list.push(at);
  attempts.set(key, list);
}
