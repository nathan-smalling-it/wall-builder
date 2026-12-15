import { createMiddleware } from "hono/factory";
import { getCookie } from "hono/cookie";
import { resolveSession, SESSION_COOKIE_NAME } from "../lib/session.js";
import type { Env, Variables } from "../env.js";

export const requireAuth = createMiddleware<{ Bindings: Env; Variables: Variables }>(async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE_NAME);
  if (!token) {
    return c.json({ error: "Not authenticated" }, 401);
  }
  const session = await resolveSession(c.env.DB, token);
  if (!session) {
    return c.json({ error: "Not authenticated" }, 401);
  }
  c.set("userId", session.userId);
  await next();
});
