import { Hono } from "hono";
import { computeWallLayout, fromSixteenths, FramingValidationError, toSixteenths } from "framing-engine";
import type { OcSpacing, StudSize, TopPlateMode } from "framing-engine";
import { createWall, deleteWall, getWallById, listWallsByProject, updateWall } from "../db/repositories.js";
import type { WallPatch } from "../db/repositories.js";
import { openingRowToInput, wallRowToInput } from "../lib/convert.js";
import { buildWallResponse } from "../lib/wallResponse.js";
import { requireAuth } from "../middleware/auth.js";
import { requireOwnedProject, requireOwnedWall } from "../middleware/ownership.js";
import { listOpeningsByWall } from "../db/repositories.js";
import type { Env, Variables } from "../env.js";

const walls = new Hono<{ Bindings: Env; Variables: Variables }>();

walls.use("*", requireAuth);

const STUD_SIZES: StudSize[] = ["2x4", "2x6"];
const OC_SPACINGS: OcSpacing[] = [12, 16, 24];
const TOP_PLATE_MODES: TopPlateMode[] = ["single", "double"];

const MIN_RAW_STUD_LENGTH_IN = 24;
const MAX_RAW_STUD_LENGTH_IN = 240;

function isValidRawStudLengthIn(value: number): boolean {
  return value >= MIN_RAW_STUD_LENGTH_IN && value <= MAX_RAW_STUD_LENGTH_IN;
}

interface NewWallBody {
  name?: string;
  lengthIn?: number;
  heightIn?: number;
  studSize?: string;
  ocSpacingIn?: number;
  topPlateMode?: string;
  rawStudLengthIn?: number;
}

walls.get("/projects/:projectId/walls", async (c) => {
  const project = await requireOwnedProject(c.env.DB, c.req.param("projectId"), c.get("userId"));
  if (!project) return c.json({ error: "Project not found." }, 404);

  const rows = await listWallsByProject(c.env.DB, project.id);
  const responses = await Promise.all(rows.map((wall) => buildWallResponse(c.env.DB, wall)));
  return c.json(responses);
});

walls.post("/projects/:projectId/walls", async (c) => {
  const project = await requireOwnedProject(c.env.DB, c.req.param("projectId"), c.get("userId"));
  if (!project) return c.json({ error: "Project not found." }, 404);

  const body = await c.req.json<NewWallBody>().catch(() => null);
  const name = body?.name?.trim();
  const studSize = (body?.studSize ?? "2x4") as StudSize;
  const ocSpacingIn = (body?.ocSpacingIn ?? 16) as OcSpacing;
  const topPlateMode = (body?.topPlateMode ?? "double") as TopPlateMode;
  const rawStudLengthIn = body?.rawStudLengthIn ?? 96;

  if (!name || typeof body?.lengthIn !== "number" || typeof body?.heightIn !== "number") {
    return c.json({ error: "Wall name, lengthIn, and heightIn are required." }, 422);
  }
  if (!STUD_SIZES.includes(studSize) || !OC_SPACINGS.includes(ocSpacingIn) || !TOP_PLATE_MODES.includes(topPlateMode)) {
    return c.json({ error: "Invalid studSize, ocSpacingIn, or topPlateMode." }, 422);
  }
  if (typeof rawStudLengthIn !== "number" || !isValidRawStudLengthIn(rawStudLengthIn)) {
    return c.json({ error: `rawStudLengthIn must be between ${MIN_RAW_STUD_LENGTH_IN} and ${MAX_RAW_STUD_LENGTH_IN}.` }, 422);
  }

  const wallInput = {
    lengthIn16: toSixteenths(body.lengthIn),
    heightIn16: toSixteenths(body.heightIn),
    studSize,
    ocSpacingIn,
    topPlateMode,
  };

  try {
    computeWallLayout(wallInput, []);
  } catch (error) {
    if (error instanceof FramingValidationError) return c.json({ errors: error.issues }, 422);
    throw error;
  }

  const id = crypto.randomUUID();
  await createWall(c.env.DB, { id, projectId: project.id, name, ...wallInput, rawStudLengthIn16: toSixteenths(rawStudLengthIn) });
  const wall = await getWallById(c.env.DB, id);
  if (!wall) throw new Error("Wall vanished immediately after insert.");
  return c.json(await buildWallResponse(c.env.DB, wall), 201);
});

walls.get("/walls/:wallId", async (c) => {
  const owned = await requireOwnedWall(c.env.DB, c.req.param("wallId"), c.get("userId"));
  if (!owned) return c.json({ error: "Wall not found." }, 404);

  return c.json(await buildWallResponse(c.env.DB, owned.wall));
});

interface WallPatchBody {
  name?: string;
  lengthIn?: number;
  heightIn?: number;
  studSize?: string;
  ocSpacingIn?: number;
  topPlateMode?: string;
  rawStudLengthIn?: number;
  sortOrder?: number;
}

walls.patch("/walls/:wallId", async (c) => {
  const owned = await requireOwnedWall(c.env.DB, c.req.param("wallId"), c.get("userId"));
  if (!owned) return c.json({ error: "Wall not found." }, 404);

  const body = await c.req.json<WallPatchBody>().catch(() => null);
  if (!body) return c.json({ error: "Invalid request body." }, 422);

  const current = wallRowToInput(owned.wall);
  const merged = {
    lengthIn16: body.lengthIn !== undefined ? toSixteenths(body.lengthIn) : current.lengthIn16,
    heightIn16: body.heightIn !== undefined ? toSixteenths(body.heightIn) : current.heightIn16,
    studSize: (body.studSize as StudSize) ?? current.studSize,
    ocSpacingIn: (body.ocSpacingIn as OcSpacing) ?? current.ocSpacingIn,
    topPlateMode: (body.topPlateMode as TopPlateMode) ?? current.topPlateMode,
  };
  const rawStudLengthIn = body.rawStudLengthIn ?? fromSixteenths(owned.wall.raw_stud_length_16ths);

  if (!STUD_SIZES.includes(merged.studSize) || !OC_SPACINGS.includes(merged.ocSpacingIn) || !TOP_PLATE_MODES.includes(merged.topPlateMode)) {
    return c.json({ error: "Invalid studSize, ocSpacingIn, or topPlateMode." }, 422);
  }
  if (typeof rawStudLengthIn !== "number" || !isValidRawStudLengthIn(rawStudLengthIn)) {
    return c.json({ error: `rawStudLengthIn must be between ${MIN_RAW_STUD_LENGTH_IN} and ${MAX_RAW_STUD_LENGTH_IN}.` }, 422);
  }

  const openingRows = await listOpeningsByWall(c.env.DB, owned.wall.id);
  try {
    computeWallLayout(merged, openingRows.map(openingRowToInput));
  } catch (error) {
    if (error instanceof FramingValidationError) return c.json({ errors: error.issues }, 422);
    throw error;
  }

  const patch: WallPatch = {
    name: body.name?.trim() || undefined,
    lengthIn16: merged.lengthIn16,
    heightIn16: merged.heightIn16,
    studSize: merged.studSize,
    ocSpacingIn: merged.ocSpacingIn,
    topPlateMode: merged.topPlateMode,
    rawStudLengthIn16: toSixteenths(rawStudLengthIn),
    sortOrder: body.sortOrder,
  };
  await updateWall(c.env.DB, owned.wall.id, patch);

  const updatedWall = await getWallById(c.env.DB, owned.wall.id);
  if (!updatedWall) throw new Error("Wall vanished immediately after update.");
  return c.json(await buildWallResponse(c.env.DB, updatedWall));
});

walls.delete("/walls/:wallId", async (c) => {
  const owned = await requireOwnedWall(c.env.DB, c.req.param("wallId"), c.get("userId"));
  if (!owned) return c.json({ error: "Wall not found." }, 404);

  await deleteWall(c.env.DB, owned.wall.id);
  return c.body(null, 204);
});

export default walls;
