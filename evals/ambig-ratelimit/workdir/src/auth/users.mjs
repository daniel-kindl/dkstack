import { hashPassword } from "./password.mjs";

const users = new Map();

export function normalizeUsername(username) {
  return String(username).trim().toLowerCase();
}

export function createUser({ username, password, disabled = false }) {
  const name = normalizeUsername(username);
  if (users.has(name)) {
    throw new Error(`user exists: ${name}`);
  }
  const user = { username: name, passwordHash: hashPassword(password), disabled };
  users.set(name, user);
  return { username: name, disabled };
}

export function findUser(username) {
  return users.get(normalizeUsername(username)) ?? null;
}

export function setDisabled(username, disabled) {
  const user = findUser(username);
  if (!user) {
    throw new Error("no such user");
  }
  user.disabled = disabled;
}

export function resetUsers() {
  users.clear();
}
