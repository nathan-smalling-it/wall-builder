export interface User {
  id: string;
  email: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
  wallCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export type StudSize = "2x4" | "2x6";
export type OcSpacing = 12 | 16 | 24;
export type TopPlateMode = "single" | "double";
export type OpeningKind = "door" | "window";

export interface Wall {
  id: string;
  projectId: string;
  name: string;
  sortOrder: number;
  lengthIn: number;
  heightIn: number;
  studSize: StudSize;
  ocSpacingIn: OcSpacing;
  topPlateMode: TopPlateMode;
  rawStudLengthIn: number;
  createdAt: string;
  updatedAt: string;
}

export interface Opening {
  id: string;
  wallId: string;
  kind: OpeningKind;
  positionIn: number;
  roughWidthIn: number;
  roughHeightIn: number;
  sillHeightIn: number | null;
  label: string | null;
  sortOrder: number;
  hasStructuralHeader: boolean;
}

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

export interface FramingMemberJson {
  type: MemberType;
  x0In: number;
  x1In: number;
  y0In: number;
  y1In: number;
  openingId?: string;
  headerInfo?: HeaderInfo;
}

export interface ValidationIssue {
  field: string;
  code: string;
  message: string;
}

export interface LayoutJson {
  members: FramingMemberJson[];
  warnings: ValidationIssue[];
  errors?: ValidationIssue[];
}

export interface WallWithLayout {
  wall: Wall;
  openings: Opening[];
  layout: LayoutJson;
}

export class ApiError extends Error {
  status: number;
  issues?: ValidationIssue[];
  constructor(status: number, message: string, issues?: ValidationIssue[]) {
    super(message);
    this.status = status;
    this.issues = issues;
  }
}
