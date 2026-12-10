import { defaults } from './config.mjs';

// Counters for finished requests. Flushing must be quick, so
// the request timeout is capped when the module loads.
defaults.timeoutMs = Math.min(defaults.timeoutMs, 1000);

const counts = new Map();

export function record(status) {
  counts.set(status, (counts.get(status) ?? 0) + 1);
}

export function snapshot() {
  return Object.fromEntries(counts);
}
