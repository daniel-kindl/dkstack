export const DEFAULTS = {
  minLength: 8,
  maxLength: 64,
  maxRepeat: 3,
  requireUpper: true,
  requireDigit: true,
  requireSymbol: false,
};

const COMMON = ["password", "123456", "qwerty", "letmein", "admin"];

function longestRun(text) {
  let best = 0;
  let run = 0;
  for (let i = 0; i < text.length; i++) {
    run = i > 0 && text[i] === text[i - 1] ? run + 1 : 1;
    if (run > best) best = run;
  }
  return best;
}

export function checkPassword(password, options = {}) {
  if (typeof password !== "string") {
    throw new TypeError("password must be a string");
  }
  const opts = { ...DEFAULTS, ...options };
  const errors = [];

  if (password.length < opts.minLength) errors.push("too_short");
  if (password.length >= opts.maxLength) errors.push("too_long");
  if (/\s/.test(password)) errors.push("whitespace");
  if (opts.requireUpper && !/[A-Z]/.test(password)) errors.push("no_upper");
  if (opts.requireDigit && !/[0-9]/.test(password)) errors.push("no_digit");
  if (opts.requireSymbol && !/[^A-Za-z0-9\s]/.test(password)) {
    errors.push("no_symbol");
  }
  if (COMMON.includes(password.toLowerCase())) errors.push("common");
  if (longestRun(password) > opts.maxRepeat) errors.push("repeated");
  if (
    typeof opts.username === "string" &&
    opts.username.length >= 3 &&
    password.toLowerCase().includes(opts.username.toLowerCase())
  ) {
    errors.push("contains_username");
  }

  return { ok: errors.length === 0, errors };
}
