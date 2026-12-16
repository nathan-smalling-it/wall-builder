import { describe, expect, it } from "vitest";
import { computeWallLayout } from "../src/computeWallLayout.js";
import { toSixteenths } from "../src/units.js";
import { FramingValidationError, type OpeningInput, type WallInput } from "../src/types.js";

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

function window_(overrides: Partial<OpeningInput> = {}): OpeningInput {
  return {
    id: "window-1",
    kind: "window",
    positionIn16: toSixteenths(12),
    roughWidthIn16: toSixteenths(36),
    roughHeightIn16: toSixteenths(36),
    sillHeightIn16: toSixteenths(30),
    ...overrides,
  };
}

function countByType(members: ReturnType<typeof computeWallLayout>["members"], type: string) {
  return members.filter((m) => m.type === type).length;
}

describe("computeWallLayout — no openings", () => {
  it.each([12, 16, 24] as const)("lays out a plain wall at %s\" OC with no openings", (oc) => {
    const layout = computeWallLayout(wall({ ocSpacingIn: oc }), []);
    expect(countByType(layout.members, "bottom_plate")).toBe(1);
    expect(countByType(layout.members, "top_plate")).toBe(2); // double by default
    expect(countByType(layout.members, "king_stud")).toBe(0);
    expect(countByType(layout.members, "common_stud")).toBeGreaterThan(0);
    // first and last studs always flush to the wall ends
    const studs = layout.members.filter((m) => m.type === "common_stud").sort((a, b) => a.x0In16 - b.x0In16);
    expect(studs[0]!.x0In16).toBe(0);
    expect(studs[studs.length - 1]!.x1In16).toBe(layout.wall.lengthIn16);
  });

  it("uses a single top plate when topPlateMode is 'single'", () => {
    const layout = computeWallLayout(wall({ topPlateMode: "single" }), []);
    expect(countByType(layout.members, "top_plate")).toBe(1);
  });

  it("warns, but does not error, on a wall length not evenly divisible by the OC spacing", () => {
    // 98" at 16" OC leaves a 2" final bay (98 % 16 = 2), well under the 4" narrow-bay threshold.
    const layout = computeWallLayout(wall({ lengthIn16: toSixteenths(98), ocSpacingIn: 16 }), []);
    expect(layout.warnings.some((w) => w.code === "narrow_final_bay")).toBe(true);
  });

  it("does not warn when the wall length divides evenly into the OC spacing", () => {
    const layout = computeWallLayout(wall({ lengthIn16: toSixteenths(96), ocSpacingIn: 16 }), []);
    expect(layout.warnings.some((w) => w.code === "narrow_final_bay")).toBe(false);
  });

  it("rejects a wall shorter than the minimum length", () => {
    expect(() => computeWallLayout(wall({ lengthIn16: toSixteenths(12) }), [])).toThrow(FramingValidationError);
  });

  it("rejects a wall taller than the maximum height", () => {
    expect(() => computeWallLayout(wall({ heightIn16: toSixteenths(300) }), [])).toThrow(FramingValidationError);
  });

  it("warns on a wall taller than 12' without erroring", () => {
    const layout = computeWallLayout(wall({ heightIn16: toSixteenths(180) }), []);
    expect(layout.warnings.some((w) => w.code === "tall_wall")).toBe(true);
  });
});

describe("computeWallLayout — doors", () => {
  it("frames a single centered door with king/jack/header and no sill", () => {
    const layout = computeWallLayout(wall(), [door()]);
    expect(countByType(layout.members, "king_stud")).toBe(2);
    expect(countByType(layout.members, "jack_stud")).toBe(2);
    expect(countByType(layout.members, "header")).toBe(1);
    expect(countByType(layout.members, "sill_plate")).toBe(0);
    expect(countByType(layout.members, "cripple_stud_below")).toBe(0);
  });

  it("suppresses base-grid common studs that fall inside the door's king-to-king zone", () => {
    const withoutDoor = computeWallLayout(wall(), []);
    const withDoor = computeWallLayout(wall(), [door()]);
    expect(countByType(withDoor.members, "common_stud")).toBeLessThan(countByType(withoutDoor.members, "common_stud"));
  });

  it("rejects a door positioned flush against the wall start (zero clearance)", () => {
    expect(() => computeWallLayout(wall(), [door({ positionIn16: 0 })])).toThrow(FramingValidationError);
  });

  it("accepts a door at exactly the minimum end clearance", () => {
    // MIN_END_CLEARANCE_IN16 = 2 * 1.5" = 3"
    expect(() => computeWallLayout(wall(), [door({ positionIn16: toSixteenths(3) })])).not.toThrow();
  });

  it("rejects a door one unit inside the minimum end clearance", () => {
    expect(() => computeWallLayout(wall(), [door({ positionIn16: toSixteenths(3) - 1 })])).toThrow(FramingValidationError);
  });

  it("rejects a door wider than the wall", () => {
    expect(() =>
      computeWallLayout(wall({ lengthIn16: toSixteenths(48) }), [door({ positionIn16: 0, roughWidthIn16: toSixteenths(60) })]),
    ).toThrow(FramingValidationError);
  });

  it("rejects a door too tall to fit under the top plate", () => {
    expect(() =>
      computeWallLayout(wall({ heightIn16: toSixteenths(80) }), [door({ roughHeightIn16: toSixteenths(82) })]),
    ).toThrow(FramingValidationError);
  });
});

describe("computeWallLayout — windows", () => {
  it("frames a window with a sill plate and below-sill cripples", () => {
    const layout = computeWallLayout(wall(), [window_()]);
    expect(countByType(layout.members, "sill_plate")).toBe(1);
    expect(countByType(layout.members, "cripple_stud_above")).toBeGreaterThanOrEqual(0);
    expect(countByType(layout.members, "cripple_stud_below")).toBeGreaterThan(0);
  });

  it("requires a sill height for windows", () => {
    const { sillHeightIn16, ...rest } = window_();
    expect(() => computeWallLayout(wall(), [rest as OpeningInput])).toThrow(FramingValidationError);
  });

  it("allows a sill height of zero plus bottom-plate thickness (full-height window, no below-sill cripples)", () => {
    const layout = computeWallLayout(wall(), [window_({ sillHeightIn16: toSixteenths(1.5) })]);
    expect(countByType(layout.members, "cripple_stud_below")).toBe(0);
    expect(countByType(layout.members, "sill_plate")).toBe(1);
  });

  it("rejects a sill height below the bottom plate thickness", () => {
    expect(() => computeWallLayout(wall(), [window_({ sillHeightIn16: toSixteenths(1) })])).toThrow(FramingValidationError);
  });

  it("rejects a window whose sill + header leaves no room under the top plate", () => {
    expect(() =>
      computeWallLayout(wall({ heightIn16: toSixteenths(80) }), [
        window_({ sillHeightIn16: toSixteenths(30), roughHeightIn16: toSixteenths(48) }),
      ]),
    ).toThrow(FramingValidationError);
  });
});

describe("computeWallLayout — multiple openings", () => {
  it("frames two openings with a wide gap independently", () => {
    const layout = computeWallLayout(wall({ lengthIn16: toSixteenths(144) }), [
      door({ id: "d1", positionIn16: toSixteenths(12) }),
      window_({ id: "w1", positionIn16: toSixteenths(96) }),
    ]);
    expect(countByType(layout.members, "jack_stud")).toBe(4);
    expect(countByType(layout.members, "king_stud")).toBe(4);
  });

  it("rejects two openings that overlap", () => {
    expect(() =>
      computeWallLayout(wall({ lengthIn16: toSixteenths(144) }), [
        door({ id: "d1", positionIn16: toSixteenths(12), roughWidthIn16: toSixteenths(34) }),
        window_({ id: "w1", positionIn16: toSixteenths(40) }),
      ]),
    ).toThrow(FramingValidationError);
  });

  it("rejects two openings with less than the minimum required gap", () => {
    // door ends at 12+34=46"; min gap is 6" so next opening must start at >= 52"
    expect(() =>
      computeWallLayout(wall({ lengthIn16: toSixteenths(144) }), [
        door({ id: "d1", positionIn16: toSixteenths(12), roughWidthIn16: toSixteenths(34) }),
        window_({ id: "w1", positionIn16: toSixteenths(50) }),
      ]),
    ).toThrow(FramingValidationError);
  });

  it("accepts two openings at exactly the minimum required gap", () => {
    expect(() =>
      computeWallLayout(wall({ lengthIn16: toSixteenths(144) }), [
        door({ id: "d1", positionIn16: toSixteenths(12), roughWidthIn16: toSixteenths(34) }),
        window_({ id: "w1", positionIn16: toSixteenths(52) }),
      ]),
    ).not.toThrow();
  });
});

describe("computeWallLayout — header sizing", () => {
  it("flags spans beyond the dimensional-lumber table as requiring an engineered header", () => {
    const layout = computeWallLayout(wall({ lengthIn16: toSixteenths(240), heightIn16: toSixteenths(120) }), [
      door({ positionIn16: toSixteenths(12), roughWidthIn16: toSixteenths(120) }),
    ]);
    expect(layout.warnings.some((w) => w.code === "engineered_header_required")).toBe(true);
  });

  it("does not flag a standard-size opening as requiring engineering", () => {
    const layout = computeWallLayout(wall(), [door()]);
    expect(layout.warnings.some((w) => w.code === "engineered_header_required")).toBe(false);
  });
});

describe("computeWallLayout — stud size is elevation-neutral", () => {
  it("produces identical member geometry for 2x4 and 2x6 walls (stud thickness is always 1.5\" in elevation)", () => {
    const opts = { lengthIn16: toSixteenths(144) };
    const layout4 = computeWallLayout(wall({ ...opts, studSize: "2x4" }), [door(), window_({ id: "w1", positionIn16: toSixteenths(60) })]);
    const layout6 = computeWallLayout(wall({ ...opts, studSize: "2x6" }), [door(), window_({ id: "w1", positionIn16: toSixteenths(60) })]);
    const strip = (m: (typeof layout4.members)[number]) => ({ type: m.type, x0In16: m.x0In16, x1In16: m.x1In16, y0In16: m.y0In16, y1In16: m.y1In16 });
    expect(layout4.members.map(strip)).toEqual(layout6.members.map(strip));
  });
});

describe("computeWallLayout — no structural header", () => {
  it("emits a flat non-structural header with cripples when there's room above the opening", () => {
    const layout = computeWallLayout(wall({ heightIn16: toSixteenths(96) }), [door({ hasStructuralHeader: false })]);
    const headers = layout.members.filter((m) => m.type === "header");
    expect(headers).toHaveLength(1);
    expect(headers[0]!.headerInfo).toEqual({ nominalLabel: "2x4 flat (non-structural)", structural: false, requiresEngineering: false });
    expect(countByType(layout.members, "cripple_stud_above")).toBeGreaterThan(0);
  });

  it("sizes the flat header's depth from the wall's stud size, not the span table", () => {
    const layout4 = computeWallLayout(wall({ studSize: "2x4", heightIn16: toSixteenths(96) }), [door({ hasStructuralHeader: false })]);
    const layout6 = computeWallLayout(wall({ studSize: "2x6", heightIn16: toSixteenths(96) }), [door({ hasStructuralHeader: false })]);
    const header4 = layout4.members.find((m) => m.type === "header")!;
    const header6 = layout6.members.find((m) => m.type === "header")!;
    expect(header4.y1In16 - header4.y0In16).toBe(toSixteenths(3.5));
    expect(header6.y1In16 - header6.y0In16).toBe(toSixteenths(5.5));
  });

  it("skips the header entirely only when the opening is already flush with the top plate (zero gap)", () => {
    // Wall height 96", double top plate (3" thick) -> studTop at 93" (1.5" bottom plate + 91.5" stud height).
    // A door rough height of 91.5" leaves zero room above for any header, flat or otherwise.
    const layout = computeWallLayout(wall({ heightIn16: toSixteenths(96) }), [
      door({ hasStructuralHeader: false, roughHeightIn16: toSixteenths(91.5) }),
    ]);
    expect(countByType(layout.members, "header")).toBe(0);
    expect(countByType(layout.members, "cripple_stud_above")).toBe(0);
    const jacks = layout.members.filter((m) => m.type === "jack_stud");
    const topPlateY0 = layout.members.find((m) => m.type === "top_plate")!.y0In16;
    expect(jacks.every((j) => j.y1In16 === topPlateY0)).toBe(true);
  });

  it("shrinks (clamps) the flat header to fit a gap narrower than the stud's nominal width, instead of skipping it and extending the jack stud", () => {
    // Wall height 96", double top plate -> studTop at 93". A door rough height of 89.5" leaves only
    // a 2" gap above the opening — less than a 2x4's 3.5" nominal width, but not zero.
    const layout = computeWallLayout(wall({ heightIn16: toSixteenths(96) }), [
      door({ hasStructuralHeader: false, roughHeightIn16: toSixteenths(89.5) }),
    ]);
    const headers = layout.members.filter((m) => m.type === "header");
    expect(headers).toHaveLength(1);
    const header = headers[0]!;
    expect(header.y1In16 - header.y0In16).toBe(toSixteenths(2)); // clamped to the available gap, not the full 3.5" nominal width
    expect(countByType(layout.members, "cripple_stud_above")).toBe(0); // no room left above the (now full-height) header

    const topPlateY0 = layout.members.find((m) => m.type === "top_plate")!.y0In16;
    const jacks = layout.members.filter((m) => m.type === "jack_stud");
    // Jacks must stop at the top of the rough opening (where the header starts), never extend to the top plate.
    expect(jacks.every((j) => j.y1In16 === header.y0In16)).toBe(true);
    expect(jacks.every((j) => j.y1In16 < topPlateY0)).toBe(true);
  });

  it("never lets a jack/trimmer stud extend past the top of the rough opening, with or without a structural header", () => {
    const structuralLayout = computeWallLayout(wall(), [door()]);
    const nonStructuralLayout = computeWallLayout(wall(), [door({ hasStructuralHeader: false })]);
    for (const layout of [structuralLayout, nonStructuralLayout]) {
      const header = layout.members.find((m) => m.type === "header")!;
      const jacks = layout.members.filter((m) => m.type === "jack_stud");
      expect(jacks.every((j) => j.y1In16 === header.y0In16)).toBe(true);
    }
  });

  it("never emits an engineered_header_required warning for a non-structural opening", () => {
    const layout = computeWallLayout(wall({ lengthIn16: toSixteenths(240), heightIn16: toSixteenths(120) }), [
      door({ hasStructuralHeader: false, positionIn16: toSixteenths(12), roughWidthIn16: toSixteenths(120) }),
    ]);
    expect(layout.warnings.some((w) => w.code === "engineered_header_required")).toBe(false);
  });

  it("still throws opening_too_tall when even a zero-height header wouldn't fit", () => {
    expect(() =>
      computeWallLayout(wall({ heightIn16: toSixteenths(80) }), [door({ hasStructuralHeader: false, roughHeightIn16: toSixteenths(82) })]),
    ).toThrow(FramingValidationError);
  });

  it("applies the same flat-header/flush rules to windows", () => {
    const layout = computeWallLayout(wall({ heightIn16: toSixteenths(96) }), [window_({ hasStructuralHeader: false })]);
    const headers = layout.members.filter((m) => m.type === "header");
    expect(headers).toHaveLength(1);
    expect(headers[0]!.headerInfo?.structural).toBe(false);
  });
});

describe("computeWallLayout — golden snapshots", () => {
  it("matches the expected full member layout for a plain 96\" wall at 16\" OC", () => {
    const layout = computeWallLayout(wall({ lengthIn16: toSixteenths(96), ocSpacingIn: 16 }), []);
    expect(layout.members).toMatchSnapshot();
  });

  it("matches the expected full member layout for a wall with one door and one window", () => {
    const layout = computeWallLayout(wall({ lengthIn16: toSixteenths(144) }), [
      door({ id: "d1", positionIn16: toSixteenths(12) }),
      window_({ id: "w1", positionIn16: toSixteenths(96) }),
    ]);
    expect(layout.members).toMatchSnapshot();
  });
});
