import { formatInches16ForDisplay, toSixteenths } from "framing-engine";
import type { UnitDisplayMode } from "framing-engine";

export function formatInchesDisplay(decimalInches: number, mode: UnitDisplayMode): string {
  return formatInches16ForDisplay(toSixteenths(decimalInches), mode);
}
