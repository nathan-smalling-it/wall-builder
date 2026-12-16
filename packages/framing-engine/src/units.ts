export function toSixteenths(inches: number): number {
  return Math.round(inches * 16);
}

export function fromSixteenths(units: number): number {
  return units / 16;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** Formats a 1/16" integer unit count as feet-inches-fraction, e.g. 3'-4 1/2". */
export function formatInches16(units: number): string {
  const sign = units < 0 ? "-" : "";
  const abs = Math.abs(Math.round(units));
  const feet = Math.floor(abs / 192);
  const remAfterFeet = abs - feet * 192;
  const whole = Math.floor(remAfterFeet / 16);
  const sixteenths = remAfterFeet - whole * 16;

  let fraction = "";
  if (sixteenths > 0) {
    const g = gcd(sixteenths, 16);
    fraction = ` ${sixteenths / g}/${16 / g}`;
  }
  const inchesPart = `${whole}${fraction}"`;
  return feet > 0 ? `${sign}${feet}'-${inchesPart}` : `${sign}${inchesPart}`;
}

/** Formats a 1/16" integer unit count as inches-only (no feet component), e.g. 50 1/2". */
export function formatInches16AsInches(units: number): string {
  const sign = units < 0 ? "-" : "";
  const abs = Math.abs(Math.round(units));
  const whole = Math.floor(abs / 16);
  const sixteenths = abs - whole * 16;

  let fraction = "";
  if (sixteenths > 0) {
    const g = gcd(sixteenths, 16);
    fraction = ` ${sixteenths / g}/${16 / g}`;
  }
  return `${sign}${whole}${fraction}"`;
}

export type UnitDisplayMode = "inches" | "feet-inches";

/** Dispatches to formatInches16 or formatInches16AsInches based on the given display mode. */
export function formatInches16ForDisplay(units: number, mode: UnitDisplayMode): string {
  return mode === "inches" ? formatInches16AsInches(units) : formatInches16(units);
}
