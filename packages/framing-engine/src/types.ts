/** All linear dimensions are integer counts of 1/16" units to keep framing math exact (no float drift). */
export type Inches16 = number;

export type StudSize = "2x4" | "2x6";
export type OcSpacing = 12 | 16 | 24;
export type TopPlateMode = "single" | "double";
export type OpeningKind = "door" | "window";

export interface WallInput {
  lengthIn16: Inches16;
  heightIn16: Inches16;
  /**
   * Informational only: a stud's actual thickness along the wall's length is always 1.5"
   * regardless of nominal depth (2x4 vs 2x6), since the 1.5" edge faces the sheathing in
   * elevation and the 3.5"/5.5" face is the wall's depth, perpendicular to this 2D view.
   * studSize therefore has no effect on the computed layout geometry below.
   */
  studSize: StudSize;
  ocSpacingIn: OcSpacing;
  topPlateMode: TopPlateMode;
}

export interface OpeningInput {
  id: string;
  kind: OpeningKind;
  /** Distance from wall start (x=0) to the rough opening's left edge. */
  positionIn16: Inches16;
  roughWidthIn16: Inches16;
  roughHeightIn16: Inches16;
  /** Distance from the floor line (y=0, bottom of bottom plate) to the bottom of the rough opening. Windows only. */
  sillHeightIn16?: Inches16;
  label?: string;
  /** Defaults to true. When false, skips span-table header sizing (see flatHeaderSizing in headerTable.ts). */
  hasStructuralHeader?: boolean;
}

export type OpeningLayout = OpeningInput;

export type MemberType =
  | "bottom_plate"
  | "top_plate"
  | "common_stud"
  | "king_stud"
  | "jack_stud"
  | "header"
  | "cripple_stud_above"
  | "cripple_stud_below"
  | "sill_plate";

export interface HeaderInfo {
  nominalLabel: string;
  structural: boolean;
  requiresEngineering: boolean;
}

export interface FramingMember {
  type: MemberType;
  x0In16: Inches16;
  x1In16: Inches16;
  y0In16: Inches16;
  y1In16: Inches16;
  openingId?: string;
  /** Only set on members of type "header". */
  headerInfo?: HeaderInfo;
}

export interface ValidationIssue {
  field: string;
  code: string;
  message: string;
}

export interface WallLayout {
  wall: WallInput;
  openings: OpeningLayout[];
  members: FramingMember[];
  warnings: ValidationIssue[];
}

export class FramingValidationError extends Error {
  issues: ValidationIssue[];
  constructor(issues: ValidationIssue[]) {
    super(issues.map((i) => i.message).join("; "));
    this.name = "FramingValidationError";
    this.issues = issues;
  }
}
