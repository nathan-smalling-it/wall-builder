import type { MemberType } from "../../api/types.js";

export const MEMBER_COLORS: Record<MemberType, string> = {
  bottom_plate: "#8d6e63",
  top_plate: "#6d4c41",
  common_stud: "#d7ccc8",
  king_stud: "#ffb74d",
  jack_stud: "#ffd54f",
  header: "#e57373",
  cripple_stud_above: "#90caf9",
  cripple_stud_below: "#90caf9",
  sill_plate: "#81c784",
};

export const MEMBER_LABELS: Record<MemberType, string> = {
  bottom_plate: "Bottom plate",
  top_plate: "Top plate",
  common_stud: "Common stud",
  king_stud: "King stud",
  jack_stud: "Jack/trimmer stud",
  header: "Header",
  cripple_stud_above: "Cripple stud",
  cripple_stud_below: "Cripple stud",
  sill_plate: "Sill plate",
};
