import { toSixteenths } from "./units.js";
import type { StudSize } from "./types.js";

/** Actual thickness of any "2x" dimensional lumber (1.5"), used for studs and plates alike. */
export const STUD_THICKNESS_IN16 = toSixteenths(1.5);
export const PLATE_THICKNESS_IN16 = toSixteenths(1.5);

/** Nominal width of 2x dimensional lumber, used for non-structural flat headers (see flatHeaderSizing). */
export const STUD_NOMINAL_DEPTH_IN16: Record<StudSize, number> = {
  "2x4": toSixteenths(3.5),
  "2x6": toSixteenths(5.5),
};

/** Jack + king stud thickness required beyond each side of a rough opening. */
export const SIDE_FRAMING_THICKNESS_IN16 = STUD_THICKNESS_IN16 * 2;

export const MIN_WALL_LENGTH_IN16 = toSixteenths(24);
export const MAX_WALL_LENGTH_IN16 = toSixteenths(480);

export const MIN_WALL_HEIGHT_IN16 = toSixteenths(72);
export const MAX_WALL_HEIGHT_IN16 = toSixteenths(240);
export const TALL_WALL_WARNING_IN16 = toSixteenths(144);

export const MIN_END_CLEARANCE_IN16 = SIDE_FRAMING_THICKNESS_IN16;

/** A final stud bay narrower than this (relative to OC spacing) is flagged as impractical to nail. */
export const NARROW_BAY_WARNING_FRACTION = 0.25;
