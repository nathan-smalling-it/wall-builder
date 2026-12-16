import { nailsPerJointForSize } from "framing-engine";
import type { FramingMemberJson, MemberType, StudSize } from "../../api/types.js";

const VERTICAL_TYPES = new Set<MemberType>(["common_stud", "king_stud", "jack_stud", "cripple_stud_above", "cripple_stud_below"]);

interface Joint {
  x: number;
  y: number;
  sizeLabel: string;
}

function collectJoints(members: FramingMemberJson[], studSize: StudSize): Joint[] {
  const joints: Joint[] = [];
  for (const m of members) {
    if (VERTICAL_TYPES.has(m.type)) {
      const centerX = (m.x0In + m.x1In) / 2;
      joints.push({ x: centerX, y: m.y0In, sizeLabel: studSize });
      joints.push({ x: centerX, y: m.y1In, sizeLabel: studSize });
    } else if (m.type === "header") {
      const centerY = (m.y0In + m.y1In) / 2;
      const sizeLabel = m.headerInfo?.nominalLabel ?? studSize;
      joints.push({ x: m.x0In, y: centerY, sizeLabel });
      joints.push({ x: m.x1In, y: centerY, sizeLabel });
    } else if (m.type === "sill_plate") {
      const centerY = (m.y0In + m.y1In) / 2;
      joints.push({ x: m.x0In, y: centerY, sizeLabel: studSize });
      joints.push({ x: m.x1In, y: centerY, sizeLabel: studSize });
    }
  }
  return joints;
}

export function JointMarkers({ members, studSize, wallHeightIn }: { members: FramingMemberJson[]; studSize: StudSize; wallHeightIn: number }) {
  const joints = collectJoints(members, studSize);

  return (
    <g className="joint-markers">
      {joints.map((joint, i) => {
        const svgY = wallHeightIn - joint.y;
        const nails = nailsPerJointForSize(joint.sizeLabel);
        return (
          <circle key={i} className="joint-marker" cx={joint.x} cy={svgY} r={0.55}>
            <title>{`Nail joint — ${joint.sizeLabel} (${nails} nail${nails === 1 ? "" : "s"})`}</title>
          </circle>
        );
      })}
    </g>
  );
}
