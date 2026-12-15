import { MEMBER_COLORS } from "./memberStyles.js";
import type { FramingMemberJson } from "../../api/types.js";

export function FramingMemberRect({ member, wallHeightIn }: { member: FramingMemberJson; wallHeightIn: number }) {
  const width = member.x1In - member.x0In;
  const height = member.y1In - member.y0In;
  const svgY = wallHeightIn - member.y1In;

  return (
    <rect
      x={member.x0In}
      y={svgY}
      width={width}
      height={height}
      fill={MEMBER_COLORS[member.type]}
      stroke="#3e2723"
      strokeWidth={0.1}
      data-member-type={member.type}
      data-opening-id={member.openingId}
    >
      <title>{`${member.type.replace(/_/g, " ")} — ${width.toFixed(2)}" × ${height.toFixed(2)}"`}</title>
    </rect>
  );
}
