import { Hono } from "hono";
import authRoutes from "./routes/auth.js";
import projectRoutes from "./routes/projects.js";
import wallRoutes from "./routes/walls.js";
import openingRoutes from "./routes/openings.js";
import type { Env, Variables } from "./env.js";

const app = new Hono<{ Bindings: Env; Variables: Variables }>();

app.get("/api/health", (c) => c.json({ ok: true }));

app.route("/api/auth", authRoutes);
app.route("/api/projects", projectRoutes);
app.route("/api", wallRoutes);
app.route("/api", openingRoutes);

export default app;
export type { Env };
