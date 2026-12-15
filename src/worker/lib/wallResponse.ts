import { computeWallLayout, FramingValidationError } from "framing-engine";
import { listOpeningsByWall } from "../db/repositories.js";
import type { WallRow } from "../db/repositories.js";
import { layoutToJson, openingRowToInput, openingToJson, wallRowToInput, wallToJson } from "./convert.js";

export async function buildWallResponse(db: D1Database, wall: WallRow) {
  const openingRows = await listOpeningsByWall(db, wall.id);
  const wallInput = wallRowToInput(wall);
  const openingInputs = openingRows.map(openingRowToInput);

  let layoutJson: ReturnType<typeof layoutToJson> & { errors?: unknown };
  try {
    layoutJson = layoutToJson(computeWallLayout(wallInput, openingInputs));
  } catch (error) {
    if (error instanceof FramingValidationError) {
      layoutJson = { members: [], warnings: [], errors: error.issues };
    } else {
      throw error;
    }
  }

  return {
    wall: wallToJson(wall),
    openings: openingRows.map(openingToJson),
    layout: layoutJson,
  };
}
