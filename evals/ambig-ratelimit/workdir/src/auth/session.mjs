import { randomUUID } from "node:crypto";
import { now } from "../clock.mjs";

export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

const sessions = new Map();

export function createSession(username) {
  const token = randomUUID();
  const expiresAt = now() + SESSION_TTL_MS;
  sessions.set(token, { username, expiresAt });
  return { token, expiresAt };
}

export function getSession(token) {
  const session = sessions.get(token);
  if (!session) {
    return null;
  }
  if (session.expiresAt <= now()) {
    sessions.delete(token);
    return null;
  }
  return session;
}

export function endSession(token) {
  return sessions.delete(token);
}
