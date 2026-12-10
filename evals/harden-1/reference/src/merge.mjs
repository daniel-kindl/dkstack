const BLOCKED = new Set(["__proto__", "constructor", "prototype"]);

function isObject(value) {
  return value !== null && (typeof value === "object" || typeof value === "function");
}

// Copy the values of source into target. Plain objects merge deep. Other values replace.
export function deepMerge(target, source) {
  for (const key of Object.keys(source)) {
    if (BLOCKED.has(key)) {
      continue;
    }
    const value = source[key];
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      if (!Object.hasOwn(target, key) || !isObject(target[key])) {
        target[key] = {};
      }
      deepMerge(target[key], value);
    } else {
      target[key] = value;
    }
  }
  return target;
}
