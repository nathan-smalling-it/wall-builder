import { Hono } from "hono";
import { computeWallLayout, FramingValidationError, toSixteenths } from "framing-engine";
import type { OpeningInput, OpeningKind } from "framing-engine";
import { createOpening, deleteOpening, getOpeningById, getWallById, listOpeningsByWall, updateOpening } from "../db/repositories.js";
import type { OpeningPatch } from "../db/repositories.js";
import { layoutToJson, openingRowToInput, openingToJson, wallRowToInput } from "../lib/convert.js";
import { requireAuth } from "../middleware/auth.js";
import { requireOwnedOpening, requireOwnedWall } from "../middleware/ownership.js";
import type { Env, Variables } from "../env.js";

const openings = new Hono<{ Bindings: Env; Variables: Variables }>();

openings.use("*", requireAuth);

const OPENING_KINDS: OpeningKind[] = ["door", "window"];

interface NewOpeningBody {
  kind?: string;
  positionIn?: number;
  roughWidthIn?: number;
  roughHeightIn?: number;
  sillHeightIn?: number;
  label?: string;
  hasStructuralHeader?: boolean;
}

openings.post("/walls/:wallId/openings", async (c) => {
  const owned = await requireOwnedWall(c.env.DB, c.req.param("wallId"), c.get("userId"));
  if (!owned) return c.json({ error: "Wall not found." }, 404);

  const body = await c.req.json<NewOpeningBody>().catch(() => null);
  const kind = body?.kind as OpeningKind | undefined;

  if (!kind || !OPENING_KINDS.includes(kind) || typeof body?.positionIn !== "number" || typeof body?.roughWidthIn !== "number" || typeof body?.roughHeightIn !== "number") {
    return c.json({ error: "kind, positionIn, roughWidthIn, and roughHeightIn are required." }, 422);
  }
  if (kind === "window" && typeof body.sillHeightIn !== "number") {
    return c.json({ error: "Windows require a numeric sillHeightIn." }, 422);
  }

  const newOpening: OpeningInput = {
    id: crypto.randomUUID(),
    kind,
    positionIn16: toSixteenths(body.positionIn),
    roughWidthIn16: toSixteenths(body.roughWidthIn),
    roughHeightIn16: toSixteenths(body.roughHeightIn),
    sillHeightIn16: kind === "window" ? toSixteenths(body.sillHeightIn!) : undefined,
    label: body.label?.trim() || undefined,
    hasStructuralHeader: body.hasStructuralHeader ?? true,
  };

  const existingOpenings = (await listOpeningsByWall(c.env.DB, owned.wall.id)).map(openingRowToInput);
  const wallInput = wallRowToInput(owned.wall);

  try {
    computeWallLayout(wallInput, [...existingOpenings, newOpening]);
  } catch (error) {
    if (error instanceof FramingValidationError) return c.json({ errors: error.issues }, 422);
    throw error;
  }

  await createOpening(c.env.DB, {
    id: newOpening.id,
    wallId: owned.wall.id,
    kind: newOpening.kind,
    positionIn16: newOpening.positionIn16,
    roughWidthIn16: newOpening.roughWidthIn16,
    roughHeightIn16: newOpening.roughHeightIn16,
    sillHeightIn16: newOpening.sillHeightIn16 ?? null,
    label: newOpening.label ?? null,
    hasStructuralHeader: newOpening.hasStructuralHeader,
  });

  const savedOpening = await getOpeningById(c.env.DB, newOpening.id);
  if (!savedOpening) throw new Error("Opening vanished immediately after insert.");
  const layout = computeWallLayout(wallInput, [...existingOpenings, newOpening]);
  return c.json({ opening: openingToJson(savedOpening), layout: layoutToJson(layout) }, 201);
});

interface OpeningPatchBody {
  positionIn?: number;
  roughWidthIn?: number;
  roughHeightIn?: number;
  sillHeightIn?: number | null;
  label?: string | null;
  hasStructuralHeader?: boolean;
}

openings.patch("/openings/:openingId", async (c) => {
  const owned = await requireOwnedOpening(c.env.DB, c.req.param("openingId"), c.get("userId"));
  if (!owned) return c.json({ error: "Opening not found." }, 404);

  const body = await c.req.json<OpeningPatchBody>().catch(() => null);
  if (!body) return c.json({ error: "Invalid request body." }, 422);

  const current = openingRowToInput(owned.opening);
  const merged: OpeningInput = {
    ...current,
    positionIn16: body.positionIn !== undefined ? toSixteenths(body.positionIn) : current.positionIn16,
    roughWidthIn16: body.roughWidthIn !== undefined ? toSixteenths(body.roughWidthIn) : current.roughWidthIn16,
    roughHeightIn16: body.roughHeightIn !== undefined ? toSixteenths(body.roughHeightIn) : current.roughHeightIn16,
    sillHeightIn16:
      body.sillHeightIn !== undefined ? (body.sillHeightIn === null ? undefined : toSixteenths(body.sillHeightIn)) : current.sillHeightIn16,
    label: body.label !== undefined ? body.label?.trim() || undefined : current.label,
    hasStructuralHeader: body.hasStructuralHeader !== undefined ? body.hasStructuralHeader : current.hasStructuralHeader,
  };

  const wallInput = wallRowToInput(owned.wall);
  const otherOpenings = (await listOpeningsByWall(c.env.DB, owned.wall.id)).filter((o) => o.id !== owned.opening.id).map(openingRowToInput);

  try {
    computeWallLayout(wallInput, [...otherOpenings, merged]);
  } catch (error) {
    if (error instanceof FramingValidationError) return c.json({ errors: error.issues }, 422);
    throw error;
  }

  const patch: OpeningPatch = {
    positionIn16: merged.positionIn16,
    roughWidthIn16: merged.roughWidthIn16,
    roughHeightIn16: merged.roughHeightIn16,
    sillHeightIn16: merged.sillHeightIn16 ?? null,
    label: merged.label ?? null,
    hasStructuralHeader: merged.hasStructuralHeader,
  };
  await updateOpening(c.env.DB, owned.opening.id, patch);

  const savedOpening = await getOpeningById(c.env.DB, owned.opening.id);
  if (!savedOpening) throw new Error("Opening vanished immediately after update.");
  const layout = computeWallLayout(wallInput, [...otherOpenings, merged]);
  return c.json({ opening: openingToJson(savedOpening), layout: layoutToJson(layout) });
});

openings.delete("/openings/:openingId", async (c) => {
  const owned = await requireOwnedOpening(c.env.DB, c.req.param("openingId"), c.get("userId"));
  if (!owned) return c.json({ error: "Opening not found." }, 404);

  await deleteOpening(c.env.DB, owned.opening.id);

  const wall = await getWallById(c.env.DB, owned.wall.id);
  if (!wall) throw new Error("Wall vanished during opening deletion.");
  const wallInput = wallRowToInput(wall);
  const remainingOpenings = (await listOpeningsByWall(c.env.DB, wall.id)).map(openingRowToInput);
  const layout = computeWallLayout(wallInput, remainingOpenings);

  return c.json({ layout: layoutToJson(layout) });
});

export default openings;
