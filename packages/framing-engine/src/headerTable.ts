import { STUD_NOMINAL_DEPTH_IN16 } from "./constants.js";
import { toSixteenths } from "./units.js";
import type { StudSize } from "./types.js";

/**
 * Simplified, non-structural rule-of-thumb header sizing by span.
 * NOT a substitute for an engineered span table, local code review, or a licensed
 * professional's sign-off, especially on load-bearing or exterior walls.
 */
const HEADER_TABLE: Array<{ maxSpanIn: number; nominalLabel: string; heightIn: number }> = [
  { maxSpanIn: 48, nominalLabel: "2x6", heightIn: 5.5 },
  { maxSpanIn: 72, nominalLabel: "2x8", heightIn: 7.25 },
  { maxSpanIn: 96, nominalLabel: "2x10", heightIn: 9.25 },
  { maxSpanIn: 120, nominalLabel: "2x12", heightIn: 11.25 },
];

export interface HeaderSizing {
  nominalLabel: string;
  heightIn16: number;
  requiresEngineering: boolean;
  structural: boolean;
}

export function sizeHeader(spanIn16: number): HeaderSizing {
  const spanIn = spanIn16 / 16;
  for (const spec of HEADER_TABLE) {
    if (spanIn <= spec.maxSpanIn) {
      return {
        nominalLabel: spec.nominalLabel,
        heightIn16: toSixteenths(spec.heightIn),
        requiresEngineering: false,
        structural: true,
      };
    }
  }
  const largest = HEADER_TABLE[HEADER_TABLE.length - 1]!;
  return {
    nominalLabel: `engineered header required (span > ${largest.maxSpanIn}")`,
    heightIn16: toSixteenths(largest.heightIn),
    requiresEngineering: true,
    structural: true,
  };
}

/**
 * A flat, non-structural header for non-load-bearing openings: the wall's own stud
 * stock turned so its nominal width (3.5"/2x4, 5.5"/2x6) spans vertically instead of
 * sizing a header from the engineered span table.
 */
export function flatHeaderSizing(studSize: StudSize): HeaderSizing {
  return {
    nominalLabel: `${studSize} flat (non-structural)`,
    heightIn16: STUD_NOMINAL_DEPTH_IN16[studSize],
    requiresEngineering: false,
    structural: false,
  };
}
