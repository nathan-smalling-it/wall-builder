import type { FramingMember, MemberType, StudSize, ValidationIssue, WallLayout } from "./types.js";

export interface CutListLine {
  sizeLabel: string;
  lengthIn16: number;
  quantity: number;
  memberTypes: MemberType[];
  exceedsRawStudLength?: boolean;
}

export interface NailCountLine {
  sizeLabel: string;
  joints: number;
  nailsPerJoint: number;
  totalNails: number;
}

export interface RawStudPurchaseLine {
  lengthIn16: number;
  quantity: number;
}

export interface MaterialsList {
  studCutList: CutListLine[];
  plateAndSillCutList: CutListLine[];
  headerCutList: CutListLine[];
  rawStudPurchase: RawStudPurchaseLine[];
  nailCounts: NailCountLine[];
  warnings: ValidationIssue[];
}

const VERTICAL_STUD_TYPES: MemberType[] = ["common_stud", "king_stud", "jack_stud", "cripple_stud_above", "cripple_stud_below"];
const PLATE_AND_SILL_TYPES: MemberType[] = ["bottom_plate", "top_plate", "sill_plate"];

/** 2x4 -> 2 nails/joint, 2x6 -> 3, 2x8/2x10/2x12 headers extend the 2x6 convention upward. */
export function nailsPerJointForSize(sizeLabel: string): number {
  if (sizeLabel.startsWith("2x4")) return 2;
  return 3;
}

function groupByLength(members: FramingMember[], lengthOf: (m: FramingMember) => number, sizeLabel: string): CutListLine[] {
  const groups = new Map<number, { quantity: number; memberTypes: Set<MemberType> }>();
  for (const m of members) {
    const length = lengthOf(m);
    const group = groups.get(length) ?? { quantity: 0, memberTypes: new Set<MemberType>() };
    group.quantity += 1;
    group.memberTypes.add(m.type);
    groups.set(length, group);
  }
  return Array.from(groups.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([lengthIn16, group]) => ({
      sizeLabel,
      lengthIn16,
      quantity: group.quantity,
      memberTypes: Array.from(group.memberTypes),
    }));
}

export function computeMaterialsList(layout: WallLayout, options: { rawStudLengthIn16: number }): MaterialsList {
  const warnings: ValidationIssue[] = [];
  const studSize: StudSize = layout.wall.studSize;

  const verticalMembers = layout.members.filter((m) => VERTICAL_STUD_TYPES.includes(m.type));
  const plateAndSillMembers = layout.members.filter((m) => PLATE_AND_SILL_TYPES.includes(m.type));
  const headerMembers = layout.members.filter((m) => m.type === "header");

  const studCutList = groupByLength(verticalMembers, (m) => m.y1In16 - m.y0In16, studSize).map((line) => {
    const exceeds = line.lengthIn16 > options.rawStudLengthIn16;
    if (exceeds) {
      warnings.push({
        field: "materialsList.studCutList",
        code: "exceeds_raw_stud_length",
        message: `${line.quantity} ${line.sizeLabel} stud(s) at ${(line.lengthIn16 / 16).toFixed(2)}" exceed the configured raw stud length (${(options.rawStudLengthIn16 / 16).toFixed(2)}") — requires splicing or longer stock.`,
      });
    }
    return { ...line, exceedsRawStudLength: exceeds };
  });

  const plateAndSillCutList = groupByLength(plateAndSillMembers, (m) => m.x1In16 - m.x0In16, studSize);

  const headerGroups = new Map<string, { nominalLabel: string; quantity: number; memberTypes: Set<MemberType> }>();
  for (const m of headerMembers) {
    const length = m.x1In16 - m.x0In16;
    const nominalLabel = m.headerInfo?.nominalLabel ?? studSize;
    const key = `${nominalLabel}__${length}`;
    const group = headerGroups.get(key) ?? { nominalLabel, quantity: 0, memberTypes: new Set<MemberType>() };
    group.quantity += 1;
    group.memberTypes.add(m.type);
    headerGroups.set(key, group);
  }
  const headerCutList: CutListLine[] = Array.from(headerGroups.entries())
    .map(([key, group]) => {
      const lengthIn16 = Number(key.split("__")[1]);
      return { sizeLabel: group.nominalLabel, lengthIn16, quantity: group.quantity, memberTypes: Array.from(group.memberTypes) };
    })
    .sort((a, b) => a.sizeLabel.localeCompare(b.sizeLabel) || a.lengthIn16 - b.lengthIn16);

  let rawStudTotal = 0;
  for (const line of studCutList) {
    if (!line.exceedsRawStudLength) rawStudTotal += line.quantity;
  }
  const rawStudPurchase: RawStudPurchaseLine[] = rawStudTotal > 0 ? [{ lengthIn16: options.rawStudLengthIn16, quantity: rawStudTotal }] : [];

  const nailGroups = new Map<string, { joints: number; nailsPerJoint: number }>();
  function addJoints(sizeLabel: string, joints: number) {
    const nailsPerJoint = nailsPerJointForSize(sizeLabel);
    const group = nailGroups.get(sizeLabel) ?? { joints: 0, nailsPerJoint };
    group.joints += joints;
    nailGroups.set(sizeLabel, group);
  }
  // Every vertical stud-type member contributes 2 joints (top + bottom), at the wall's stud size rate.
  addJoints(studSize, verticalMembers.length * 2);
  // Every header member contributes 2 joints (its two ends into the king studs), at its own lumber size rate.
  for (const m of headerMembers) {
    addJoints(m.headerInfo?.nominalLabel ?? studSize, 2);
  }
  // Every sill plate contributes 2 joints (its two ends into jack/king studs), at the wall's stud size rate.
  const sillCount = layout.members.filter((m) => m.type === "sill_plate").length;
  addJoints(studSize, sillCount * 2);
  // Plates contribute no joints of their own — already counted from the stud's end.

  const nailCounts: NailCountLine[] = Array.from(nailGroups.entries())
    .filter(([, g]) => g.joints > 0)
    .map(([sizeLabel, g]) => ({ sizeLabel, joints: g.joints, nailsPerJoint: g.nailsPerJoint, totalNails: g.joints * g.nailsPerJoint }));

  return { studCutList, plateAndSillCutList, headerCutList, rawStudPurchase, nailCounts, warnings };
}
