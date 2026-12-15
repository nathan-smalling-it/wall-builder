import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { createUser, getUserByEmail, getUserById } from "../db/repositories.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { endSession, SESSION_COOKIE_NAME, startSession } from "../lib/session.js";
import { requireAuth } from "../middleware/auth.js";
import type { Env, Variables } from "../env.js";

const auth = new Hono<{ Bindings: Env; Variables: Variables }>();

function setSessionCookie(c: Context<{ Bindings: Env; Variables: Variables }>, token: string, maxAgeSeconds: number) {
  setCookie(c, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    path: "/",
    maxAge: maxAgeSeconds,
  });
}

auth.post("/register", async (c) => {
  const body = await c.req.json<{ email?: string; password?: string }>().catch(() => null);
  const email = body?.email?.trim().toLowerCase();
  const password = body?.password;

  if (!email || !email.includes("@") || !password || password.length < 8) {
    return c.json({ error: "Valid email and password (min 8 characters) are required." }, 422);
  }

  const existing = await getUserByEmail(c.env.DB, email);
  if (existing) {
    return c.json({ error: "An account with that email already exists." }, 409);
  }

  const id = crypto.randomUUID();
  const passwordHash = await hashPassword(password);
  await createUser(c.env.DB, { id, email, passwordHash });

  const { token, maxAgeSeconds } = await startSession(c.env.DB, id);
  setSessionCookie(c, token, maxAgeSeconds);

  return c.json({ user: { id, email } }, 201);
});

auth.post("/login", async (c) => {
  const body = await c.req.json<{ email?: string; password?: string }>().catch(() => null);
  const email = body?.email?.trim().toLowerCase();
  const password = body?.password;

  if (!email || !password) {
    return c.json({ error: "Email and password are required." }, 422);
  }

  const user = await getUserByEmail(c.env.DB, email);
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return c.json({ error: "Invalid email or password." }, 401);
  }

  const { token, maxAgeSeconds } = await startSession(c.env.DB, user.id);
  setSessionCookie(c, token, maxAgeSeconds);

  return c.json({ user: { id: user.id, email: user.email } });
});

auth.post("/logout", async (c) => {
  const token = getCookie(c, SESSION_COOKIE_NAME);
  if (token) await endSession(c.env.DB, token);
  deleteCookie(c, SESSION_COOKIE_NAME, { path: "/" });
  return c.body(null, 204);
});

auth.get("/me", requireAuth, async (c) => {
  const user = await getUserById(c.env.DB, c.get("userId"));
  if (!user) return c.json({ error: "Not authenticated" }, 401);
  return c.json({ user: { id: user.id, email: user.email } });
});

export default auth;
