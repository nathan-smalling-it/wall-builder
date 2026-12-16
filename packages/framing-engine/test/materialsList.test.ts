import { describe, expect, it } from "vitest";
import { computeWallLayout } from "../src/computeWallLayout.js";
import { computeMaterialsList } from "../src/materialsList.js";
import { toSixteenths } from "../src/units.js";
import type { OpeningInput, WallInput } from "../src/types.js";

function wall(overrides: Partial<WallInput> = {}): WallInput {
  return {
    lengthIn16: toSixteenths(96),
    heightIn16: toSixteenths(96),
    studSize: "2x4",
    ocSpacingIn: 16,
    topPlateMode: "double",
    ...overrides,
  };
}

function door(overrides: Partial<OpeningInput> = {}): OpeningInput {
  return {
    id: "door-1",
    kind: "door",
    positionIn16: toSixteenths(12),
    roughWidthIn16: toSixteenths(34),
    roughHeightIn16: toSixteenths(82),
    ...overrides,
  };
}

describe("computeMaterialsList — plain wall, no openings", () => {
  const layout = computeWallLayout(wall(), []);
  const commonStuds = layout.members.filter((m) => m.type === "common_stud");

  it("aggregates all common studs (same height) into a single 2x4 cut-list line", () => {
    const materials = computeMaterialsList(layout, { rawStudLengthIn16: toSixteenths(96) });
    expect(materials.studCutList).toHaveLength(1);
    expect(materials.studCutList[0]).toMatchObject({ sizeLabel: "2x4", quantity: commonStuds.length });
    expect(materials.headerCutList).toHaveLength(0);
  });

  it("groups the bottom plate and both top-plate layers (same length) into one plate cut-list line", () => {
    const materials = computeMaterialsList(layout, { rawStudLengthIn16: toSixteenths(96) });
    expect(materials.plateAndSillCutList).toHaveLength(1);
    expect(materials.plateAndSillCutList[0]?.quantity).toBe(3); // bottom_plate + 2x top_plate
  });

  it("rolls all studs into one raw-stud purchase line when they fit within the configured raw length", () => {
    const materials = computeMaterialsList(layout, { rawStudLengthIn16: toSixteenths(96) });
    expect(materials.rawStudPurchase).toEqual([{ lengthIn16: toSixteenths(96), quantity: commonStuds.length }]);
    expect(materials.warnings.some((w) => w.code === "exceeds_raw_stud_length")).toBe(false);
  });

  it("excludes studs that exceed the configured raw stud length and warns instead of silently including them", () => {
    const materials = computeMaterialsList(layout, { rawStudLengthIn16: toSixteenths(90) });
    expect(materials.studCutList[0]?.exceedsRawStudLength).toBe(true);
    expect(materials.rawStudPurchase).toHaveLength(0);
    expect(materials.warnings.some((w) => w.code === "exceeds_raw_stud_length")).toBe(true);
  });

  it("counts 2 nails per joint for a 2x4 wall, 2 joints per stud, none attributed to the plates", () => {
    const materials = computeMaterialsList(layout, { rawStudLengthIn16: toSixteenths(96) });
    const line = materials.nailCounts.find((n) => n.sizeLabel === "2x4")!;
    expect(line.joints).toBe(commonStuds.length * 2);
    expect(line.nailsPerJoint).toBe(2);
    expect(line.totalNails).toBe(commonStuds.length * 2 * 2);
  });
});

describe("computeMaterialsList — structural vs. non-structural header lumber", () => {
  it("keeps a structural header's engineered size in its own bucket, separate from the stud-size cut list", () => {
    const layout = computeWallLayout(wall(), [door()]);
    const materials = computeMaterialsList(layout, { rawStudLengthIn16: toSixteenths(96) });
    expect(materials.headerCutList).toHaveLength(1);
    expect(materials.headerCutList[0]!.sizeLabel).toBe("2x6");
    expect(materials.studCutList.every((l) => l.sizeLabel === "2x4")).toBe(true);

    const line2x6 = materials.nailCounts.find((n) => n.sizeLabel === "2x6")!;
    expect(line2x6).toMatchObject({ joints: 2, nailsPerJoint: 3, totalNails: 6 });
  });

  it("labels a non-structural flat header by the wall's stud size, not an engineered size", () => {
    const layout = computeWallLayout(wall(), [door({ hasStructuralHeader: false })]);
    const materials = computeMaterialsList(layout, { rawStudLengthIn16: toSixteenths(96) });
    expect(materials.headerCutList).toHaveLength(1);
    expect(materials.headerCutList[0]!.sizeLabel).toBe("2x4 flat (non-structural)");
  });
});
