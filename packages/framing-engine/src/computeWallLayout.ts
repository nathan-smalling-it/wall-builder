import { PLATE_THICKNESS_IN16, STUD_THICKNESS_IN16, SIDE_FRAMING_THICKNESS_IN16, NARROW_BAY_WARNING_FRACTION } from "./constants.js";
import { flatHeaderSizing, sizeHeader } from "./headerTable.js";
import { formatInches16 } from "./units.js";
import { topPlateThicknessIn16, validateOpenings, validateWall } from "./validate.js";
import {
  FramingValidationError,
  type FramingMember,
  type OpeningInput,
  type ValidationIssue,
  type WallInput,
  type WallLayout,
} from "./types.js";

function gridCenters(lengthIn16: number, ocSpacingIn: WallInput["ocSpacingIn"]): number[] {
  const ocIn16 = ocSpacingIn * 16;
  const centers: number[] = [];
  let k = 1;
  while (k * ocIn16 < lengthIn16) {
    centers.push(k * ocIn16);
    k++;
  }
  return centers;
}

function baseStudXSpans(lengthIn16: number, ocSpacingIn: WallInput["ocSpacingIn"]): Array<[number, number]> {
  const half = STUD_THICKNESS_IN16 / 2;
  const spans: Array<[number, number]> = [[0, STUD_THICKNESS_IN16]];

  for (const center of gridCenters(lengthIn16, ocSpacingIn)) {
    const x0 = center - half;
    const x1 = center + half;
    if (x0 >= STUD_THICKNESS_IN16 && x1 <= lengthIn16 - STUD_THICKNESS_IN16) {
      spans.push([x0, x1]);
    }
  }

  spans.push([lengthIn16 - STUD_THICKNESS_IN16, lengthIn16]);
  return spans;
}

function crippleXSpansWithin(
  jackToJackX0: number,
  jackToJackX1: number,
  lengthIn16: number,
  ocSpacingIn: WallInput["ocSpacingIn"],
): Array<[number, number]> {
  const half = STUD_THICKNESS_IN16 / 2;
  const spans: Array<[number, number]> = [];
  for (const center of gridCenters(lengthIn16, ocSpacingIn)) {
    const x0 = center - half;
    const x1 = center + half;
    if (x0 >= jackToJackX0 && x1 <= jackToJackX1) {
      spans.push([x0, x1]);
    }
  }
  return spans;
}

export function computeWallLayout(wall: WallInput, openings: OpeningInput[]): WallLayout {
  const wallValidation = validateWall(wall);
  const openingValidation = wallValidation.errors.length === 0 ? validateOpenings(wall, openings) : { errors: [], warnings: [] };

  const errors = [...wallValidation.errors, ...openingValidation.errors];
  if (errors.length > 0) {
    throw new FramingValidationError(errors);
  }

  const warnings: ValidationIssue[] = [...wallValidation.warnings, ...openingValidation.warnings];

  const topBottomIn16 = wall.heightIn16 - topPlateThicknessIn16(wall);
  const studTopIn16 = topBottomIn16;
  const studBottomIn16 = PLATE_THICKNESS_IN16;
  const members: FramingMember[] = [];

  // Bottom plate — continuous, uninterrupted by openings.
  members.push({ type: "bottom_plate", x0In16: 0, x1In16: wall.lengthIn16, y0In16: 0, y1In16: PLATE_THICKNESS_IN16 });

  // Top plate(s) — continuous, uninterrupted by openings.
  const topPlateLayers = wall.topPlateMode === "double" ? 2 : 1;
  for (let layer = 0; layer < topPlateLayers; layer++) {
    const y0 = wall.heightIn16 - PLATE_THICKNESS_IN16 * (layer + 1);
    members.push({ type: "top_plate", x0In16: 0, x1In16: wall.lengthIn16, y0In16: y0, y1In16: y0 + PLATE_THICKNESS_IN16 });
  }

  const sortedOpenings = [...openings].sort((a, b) => a.positionIn16 - b.positionIn16);

  // Opening framing: king/jack studs, header, sill + cripples.
  for (const opening of sortedOpenings) {
    const jackLeftX0 = opening.positionIn16 - STUD_THICKNESS_IN16;
    const jackRightX1 = opening.positionIn16 + opening.roughWidthIn16 + STUD_THICKNESS_IN16;
    const structural = opening.hasStructuralHeader ?? true;
    const headerSizing = structural ? sizeHeader(opening.roughWidthIn16 + STUD_THICKNESS_IN16 * 2) : flatHeaderSizing(wall.studSize);
    const headerBottom =
      opening.kind === "door"
        ? PLATE_THICKNESS_IN16 + opening.roughHeightIn16
        : (opening.sillHeightIn16 ?? 0) + PLATE_THICKNESS_IN16 + opening.roughHeightIn16;
    // A structural header is always validated to fully fit (see validate.ts). A non-structural
    // header shrinks to whatever room remains above the rough opening, rather than being skipped
    // outright — the jack/trimmer studs always stop at the top of the rough opening (headerBottom),
    // never extending past it, regardless of whether a header fits at full nominal size.
    const availableGapIn16 = studTopIn16 - headerBottom;
    const headerHeightIn16 = structural ? headerSizing.heightIn16 : Math.min(headerSizing.heightIn16, availableGapIn16);
    const emitHeader = headerHeightIn16 > 0;
    const headerTop = headerBottom + headerHeightIn16;

    // King studs — full wall height, outside the jacks.
    members.push(
      { type: "king_stud", x0In16: jackLeftX0 - STUD_THICKNESS_IN16, x1In16: jackLeftX0, y0In16: studBottomIn16, y1In16: studTopIn16, openingId: opening.id },
      { type: "king_stud", x0In16: jackRightX1, x1In16: jackRightX1 + STUD_THICKNESS_IN16, y0In16: studBottomIn16, y1In16: studTopIn16, openingId: opening.id },
    );

    // Jack/trimmer studs — bottom plate to underside of header. Jacks support the header (or the
    // space a header would occupy) and never extend past the top of the rough opening.
    members.push(
      { type: "jack_stud", x0In16: jackLeftX0, x1In16: opening.positionIn16, y0In16: studBottomIn16, y1In16: headerBottom, openingId: opening.id },
      { type: "jack_stud", x0In16: opening.positionIn16 + opening.roughWidthIn16, x1In16: jackRightX1, y0In16: studBottomIn16, y1In16: headerBottom, openingId: opening.id },
    );

    if (emitHeader) {
      // Header — spans jack-to-jack.
      members.push({
        type: "header",
        x0In16: jackLeftX0,
        x1In16: jackRightX1,
        y0In16: headerBottom,
        y1In16: headerTop,
        openingId: opening.id,
        headerInfo: { nominalLabel: headerSizing.nominalLabel, structural: headerSizing.structural, requiresEngineering: headerSizing.requiresEngineering },
      });

      // Cripples above the header, up to the top plate — strictly within the rough opening, not over the jacks.
      for (const [x0, x1] of crippleXSpansWithin(opening.positionIn16, opening.positionIn16 + opening.roughWidthIn16, wall.lengthIn16, wall.ocSpacingIn)) {
        if (headerTop < studTopIn16) {
          members.push({ type: "cripple_stud_above", x0In16: x0, x1In16: x1, y0In16: headerTop, y1In16: studTopIn16, openingId: opening.id });
        }
      }
    }

    if (opening.kind === "window") {
      const sillHeight = opening.sillHeightIn16 ?? 0;
      const sillTop = sillHeight + PLATE_THICKNESS_IN16;

      members.push({ type: "sill_plate", x0In16: jackLeftX0, x1In16: jackRightX1, y0In16: sillHeight, y1In16: sillTop, openingId: opening.id });

      if (sillHeight > studBottomIn16) {
        for (const [x0, x1] of crippleXSpansWithin(opening.positionIn16, opening.positionIn16 + opening.roughWidthIn16, wall.lengthIn16, wall.ocSpacingIn)) {
          members.push({ type: "cripple_stud_below", x0In16: x0, x1In16: x1, y0In16: studBottomIn16, y1In16: sillHeight, openingId: opening.id });
        }
      }
    }
  }

  // Base common-stud grid, with any stud overlapping an opening's king-to-king zone dropped.
  const openingZones = sortedOpenings.map((o): [number, number] => [
    o.positionIn16 - SIDE_FRAMING_THICKNESS_IN16,
    o.positionIn16 + o.roughWidthIn16 + SIDE_FRAMING_THICKNESS_IN16,
  ]);

  for (const [x0, x1] of baseStudXSpans(wall.lengthIn16, wall.ocSpacingIn)) {
    const interrupted = openingZones.some(([z0, z1]) => x0 < z1 && x1 > z0);
    if (!interrupted) {
      members.push({ type: "common_stud", x0In16: x0, x1In16: x1, y0In16: studBottomIn16, y1In16: studTopIn16 });
    }
  }

  const ocIn16 = wall.ocSpacingIn * 16;
  const remainder = wall.lengthIn16 % ocIn16;
  if (remainder > 0 && remainder < ocIn16 * NARROW_BAY_WARNING_FRACTION) {
    warnings.push({
      field: "wall.lengthIn16",
      code: "narrow_final_bay",
      message: `Wall length leaves a narrow final stud bay (${formatInches16(remainder)}) — consider adjusting length or accepting the tighter spacing.`,
    });
  }

  members.sort((a, b) => a.x0In16 - b.x0In16 || a.y0In16 - b.y0In16);

  return { wall, openings: sortedOpenings, members, warnings };
}
