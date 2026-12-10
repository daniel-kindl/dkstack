import { deepMerge } from "./merge.mjs";

// Read user settings from a JSON text and put them over the defaults.
export function loadConfig(defaults, json) {
  const user = JSON.parse(json);
  return deepMerge(structuredClone(defaults), user);
}
