import { describe, expect, it } from "vitest";
import { flatHeaderSizing, sizeHeader } from "../src/headerTable.js";
import { toSixteenths } from "../src/units.js";

describe("sizeHeader", () => {
  it("returns a structural sizing", () => {
    expect(sizeHeader(toSixteenths(34)).structural).toBe(true);
  });
});

describe("flatHeaderSizing", () => {
  it("sizes a 2x4 flat header at the stud's nominal 3.5\" width", () => {
    const sizing = flatHeaderSizing("2x4");
    expect(sizing).toEqual({ nominalLabel: "2x4 flat (non-structural)", heightIn16: toSixteenths(3.5), requiresEngineering: false, structural: false });
  });

  it("sizes a 2x6 flat header at the stud's nominal 5.5\" width", () => {
    const sizing = flatHeaderSizing("2x6");
    expect(sizing).toEqual({ nominalLabel: "2x6 flat (non-structural)", heightIn16: toSixteenths(5.5), requiresEngineering: false, structural: false });
  });
});
