import { fromSixteenths } from "framing-engine";
import type { OcSpacing, OpeningInput, OpeningKind, StudSize, TopPlateMode, WallInput, WallLayout } from "framing-engine";
import type { OpeningRow, ProjectRow, ProjectSummaryRow, WallRow } from "../db/repositories.js";

export function wallRowToInput(row: WallRow): WallInput {
  return {
    lengthIn16: row.length_in_16ths,
    heightIn16: row.height_in_16ths,
    studSize: row.stud_size as StudSize,
    ocSpacingIn: row.oc_spacing_in as OcSpacing,
    topPlateMode: row.top_plate_mode as TopPlateMode,
  };
}

export function openingRowToInput(row: OpeningRow): OpeningInput {
  return {
    id: row.id,
    kind: row.kind as OpeningKind,
    positionIn16: row.position_in_16ths,
    roughWidthIn16: row.rough_width_16ths,
    roughHeightIn16: row.rough_height_16ths,
    sillHeightIn16: row.sill_height_16ths ?? undefined,
    label: row.label ?? undefined,
    hasStructuralHeader: row.has_structural_header === 1,
  };
}

export function projectToJson(row: ProjectRow) {
  return {
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function projectSummaryToJson(row: ProjectSummaryRow) {
  return { ...projectToJson(row), wallCount: row.wall_count };
}

export function wallToJson(row: WallRow) {
  return {
    id: row.id,
    projectId: row.project_id,
    name: row.name,
    sortOrder: row.sort_order,
    lengthIn: fromSixteenths(row.length_in_16ths),
    heightIn: fromSixteenths(row.height_in_16ths),
    studSize: row.stud_size,
    ocSpacingIn: row.oc_spacing_in,
    topPlateMode: row.top_plate_mode,
    rawStudLengthIn: fromSixteenths(row.raw_stud_length_16ths),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function openingToJson(row: OpeningRow) {
  return {
    id: row.id,
    wallId: row.wall_id,
    kind: row.kind,
    positionIn: fromSixteenths(row.position_in_16ths),
    roughWidthIn: fromSixteenths(row.rough_width_16ths),
    roughHeightIn: fromSixteenths(row.rough_height_16ths),
    sillHeightIn: row.sill_height_16ths != null ? fromSixteenths(row.sill_height_16ths) : null,
    label: row.label,
    sortOrder: row.sort_order,
    hasStructuralHeader: row.has_structural_header === 1,
  };
}

export function layoutToJson(layout: WallLayout) {
  return {
    members: layout.members.map((m) => ({
      type: m.type,
      x0In: fromSixteenths(m.x0In16),
      x1In: fromSixteenths(m.x1In16),
      y0In: fromSixteenths(m.y0In16),
      y1In: fromSixteenths(m.y1In16),
      openingId: m.openingId,
      headerInfo: m.headerInfo,
    })),
    warnings: layout.warnings,
  };
}
