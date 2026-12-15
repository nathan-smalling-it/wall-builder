import { Hono } from "hono";
import { createProject, deleteProject, listProjectsByUser, listWallsByProject, updateProjectName } from "../db/repositories.js";
import { projectSummaryToJson, projectToJson, wallToJson } from "../lib/convert.js";
import { requireAuth } from "../middleware/auth.js";
import { requireOwnedProject } from "../middleware/ownership.js";
import type { Env, Variables } from "../env.js";

const projects = new Hono<{ Bindings: Env; Variables: Variables }>();

projects.use("*", requireAuth);

projects.get("/", async (c) => {
  const rows = await listProjectsByUser(c.env.DB, c.get("userId"));
  return c.json(rows.map(projectSummaryToJson));
});

projects.post("/", async (c) => {
  const body = await c.req.json<{ name?: string }>().catch(() => null);
  const name = body?.name?.trim();
  if (!name) return c.json({ error: "Project name is required." }, 422);

  const id = crypto.randomUUID();
  await createProject(c.env.DB, { id, userId: c.get("userId"), name });
  return c.json({ project: { id, name } }, 201);
});

projects.get("/:projectId", async (c) => {
  const project = await requireOwnedProject(c.env.DB, c.req.param("projectId"), c.get("userId"));
  if (!project) return c.json({ error: "Project not found." }, 404);

  const walls = await listWallsByProject(c.env.DB, project.id);
  return c.json({ project: projectToJson(project), walls: walls.map(wallToJson) });
});

projects.patch("/:projectId", async (c) => {
  const project = await requireOwnedProject(c.env.DB, c.req.param("projectId"), c.get("userId"));
  if (!project) return c.json({ error: "Project not found." }, 404);

  const body = await c.req.json<{ name?: string }>().catch(() => null);
  const name = body?.name?.trim();
  if (!name) return c.json({ error: "Project name is required." }, 422);

  await updateProjectName(c.env.DB, project.id, name);
  return c.json({ project: { ...projectToJson(project), name } });
});

projects.delete("/:projectId", async (c) => {
  const project = await requireOwnedProject(c.env.DB, c.req.param("projectId"), c.get("userId"));
  if (!project) return c.json({ error: "Project not found." }, 404);

  await deleteProject(c.env.DB, project.id);
  return c.body(null, 204);
});

export default projects;
