import { toBase64Url } from "./base64.js";
import { createSession, deleteSession, getSession } from "../db/repositories.js";

export const SESSION_COOKIE_NAME = "session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export function generateSessionToken(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function startSession(db: D1Database, userId: string): Promise<{ token: string; maxAgeSeconds: number }> {
  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  await createSession(db, { token, userId, expiresAt });
  return { token, maxAgeSeconds: SESSION_TTL_MS / 1000 };
}

export async function resolveSession(db: D1Database, token: string): Promise<{ userId: string } | null> {
  const session = await getSession(db, token);
  if (!session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    await deleteSession(db, token);
    return null;
  }
  return { userId: session.user_id };
}

export async function endSession(db: D1Database, token: string): Promise<void> {
  await deleteSession(db, token);
}
