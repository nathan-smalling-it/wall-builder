import { formatInches16, toSixteenths } from "framing-engine";

export function formatInchesDisplay(decimalInches: number): string {
  return formatInches16(toSixteenths(decimalInches));
}
