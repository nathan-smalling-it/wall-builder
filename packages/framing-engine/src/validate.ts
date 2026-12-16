import {
  MAX_WALL_HEIGHT_IN16,
  MAX_WALL_LENGTH_IN16,
  MIN_END_CLEARANCE_IN16,
  MIN_WALL_HEIGHT_IN16,
  MIN_WALL_LENGTH_IN16,
  PLATE_THICKNESS_IN16,
  STUD_THICKNESS_IN16,
  TALL_WALL_WARNING_IN16,
} from "./constants.js";
import { sizeHeader } from "./headerTable.js";
import { formatInches16 } from "./units.js";
import type { OpeningInput, ValidationIssue, WallInput } from "./types.js";

export interface ValidationResult {
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

export function topPlateThicknessIn16(wall: WallInput): number {
  return wall.topPlateMode === "double" ? PLATE_THICKNESS_IN16 * 2 : PLATE_THICKNESS_IN16;
}

export function studHeightIn16(wall: WallInput): number {
  return wall.heightIn16 - PLATE_THICKNESS_IN16 - topPlateThicknessIn16(wall);
}

export function validateWall(wall: WallInput): ValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  if (wall.lengthIn16 < MIN_WALL_LENGTH_IN16 || wall.lengthIn16 > MAX_WALL_LENGTH_IN16) {
    errors.push({
      field: "wall.lengthIn16",
      code: "wall_length_out_of_range",
      message: `Wall length ${formatInches16(wall.lengthIn16)} must be between ${formatInches16(MIN_WALL_LENGTH_IN16)} and ${formatInches16(MAX_WALL_LENGTH_IN16)}.`,
    });
  }

  if (wall.heightIn16 < MIN_WALL_HEIGHT_IN16 || wall.heightIn16 > MAX_WALL_HEIGHT_IN16) {
    errors.push({
      field: "wall.heightIn16",
      code: "wall_height_out_of_range",
      message: `Wall height ${formatInches16(wall.heightIn16)} must be between ${formatInches16(MIN_WALL_HEIGHT_IN16)} and ${formatInches16(MAX_WALL_HEIGHT_IN16)}.`,
    });
  } else if (wall.heightIn16 > TALL_WALL_WARNING_IN16) {
    warnings.push({
      field: "wall.heightIn16",
      code: "tall_wall",
      message: `Wall height ${formatInches16(wall.heightIn16)} exceeds ${formatInches16(TALL_WALL_WARNING_IN16)} — may require engineered/longer studs beyond standard stock lengths.`,
    });
  }

  return { errors, warnings };
}

export function validateOpenings(wall: WallInput, openings: OpeningInput[]): ValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const topBottomIn16 = wall.heightIn16 - topPlateThicknessIn16(wall);

  const sorted = [...openings].sort((a, b) => a.positionIn16 - b.positionIn16);

  for (const opening of sorted) {
    const field = `openings.${opening.id}`;

    if (opening.roughWidthIn16 <= 0) {
      errors.push({ field, code: "invalid_width", message: `Opening "${opening.label ?? opening.id}" must have a positive width.` });
      continue;
    }
    if (opening.roughHeightIn16 <= 0) {
      errors.push({ field, code: "invalid_height", message: `Opening "${opening.label ?? opening.id}" must have a positive height.` });
      continue;
    }
    if (opening.kind === "window" && opening.sillHeightIn16 === undefined) {
      errors.push({ field, code: "missing_sill_height", message: `Window "${opening.label ?? opening.id}" requires a sill height.` });
      continue;
    }

    if (opening.positionIn16 < 0 || opening.positionIn16 + opening.roughWidthIn16 > wall.lengthIn16) {
      errors.push({ field, code: "opening_exceeds_wall", message: `Opening "${opening.label ?? opening.id}" exceeds the wall length.` });
      continue;
    }

    if (
      opening.positionIn16 < MIN_END_CLEARANCE_IN16 ||
      wall.lengthIn16 - (opening.positionIn16 + opening.roughWidthIn16) < MIN_END_CLEARANCE_IN16
    ) {
      errors.push({
        field,
        code: "insufficient_end_clearance",
        message: `Opening "${opening.label ?? opening.id}" is too close to the end of the wall — needs at least ${formatInches16(MIN_END_CLEARANCE_IN16)} clearance for king/jack studs.`,
      });
      continue;
    }

    const structural = opening.hasStructuralHeader ?? true;
    const header = structural ? sizeHeader(opening.roughWidthIn16 + STUD_THICKNESS_IN16 * 2) : undefined;
    if (header?.requiresEngineering) {
      warnings.push({
        field,
        code: "engineered_header_required",
        message: `Opening "${opening.label ?? opening.id}" spans wider than standard dimensional lumber headers support — ${header.nominalLabel}.`,
      });
    }

    // A structural header must have room for its engineered size; a non-structural header
    // is simply skipped if it doesn't fit (the top plate acts as the header), so only the
    // opening's own rough height needs to fit under the top plate in that case.
    const minHeaderBottomClearance = structural ? (header?.heightIn16 ?? 0) : 0;

    if (opening.kind === "door") {
      const headerBottom = PLATE_THICKNESS_IN16 + opening.roughHeightIn16;
      if (headerBottom + minHeaderBottomClearance > topBottomIn16) {
        errors.push({
          field,
          code: "opening_too_tall",
          message: `Door "${opening.label ?? opening.id}" is too tall to fit under the top plate for this wall height.`,
        });
      }
    } else {
      const sillHeight = opening.sillHeightIn16 ?? 0;
      if (sillHeight < PLATE_THICKNESS_IN16) {
        errors.push({
          field,
          code: "sill_below_bottom_plate",
          message: `Window "${opening.label ?? opening.id}" sill height must be at least the bottom plate thickness (${formatInches16(PLATE_THICKNESS_IN16)}).`,
        });
        continue;
      }
      const headerBottom = sillHeight + PLATE_THICKNESS_IN16 + opening.roughHeightIn16;
      if (headerBottom + minHeaderBottomClearance > topBottomIn16) {
        errors.push({
          field,
          code: "opening_too_tall",
          message: `Window "${opening.label ?? opening.id}" is too tall to fit under the top plate for this wall height.`,
        });
      }
    }
  }

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1]!;
    const curr = sorted[i]!;
    const gap = curr.positionIn16 - (prev.positionIn16 + prev.roughWidthIn16);
    if (gap < MIN_END_CLEARANCE_IN16 * 2) {
      errors.push({
        field: `openings.${prev.id}_${curr.id}`,
        code: "openings_too_close",
        message: `Openings "${prev.label ?? prev.id}" and "${curr.label ?? curr.id}" overlap or are too close together — each needs its own king/jack studs.`,
      });
    }
  }

  return { errors, warnings };
}
