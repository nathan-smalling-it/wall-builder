import { MEMBER_COLORS } from "./memberStyles.js";
import { formatInchesDisplay } from "../../lib/formatInches.js";
import { usePreferences } from "../../preferences/PreferencesContext.js";
import type { FramingMemberJson } from "../../api/types.js";

const VERTICAL_TYPES = new Set(["common_stud", "king_stud", "jack_stud", "cripple_stud_above", "cripple_stud_below"]);

export function FramingMemberRect({ member, wallHeightIn }: { member: FramingMemberJson; wallHeightIn: number }) {
  const { showAllMeasurements, unitDisplay } = usePreferences();
  const width = member.x1In - member.x0In;
  const height = member.y1In - member.y0In;
  const svgY = wallHeightIn - member.y1In;

  const typeLabel =
    member.type === "header" && member.headerInfo
      ? `header (${member.headerInfo.nominalLabel})`
      : member.type.replace(/_/g, " ");
  const nonStructural = member.type === "header" && member.headerInfo?.structural === false;

  const isVertical = VERTICAL_TYPES.has(member.type);
  const measurementLength = isVertical ? height : width;
  const measurementLabel = formatInchesDisplay(measurementLength, unitDisplay);
  const centerX = member.x0In + width / 2;
  const centerY = svgY + height / 2;

  return (
    <g>
      <rect
        x={member.x0In}
        y={svgY}
        width={width}
        height={height}
        fill={MEMBER_COLORS[member.type]}
        fillOpacity={nonStructural ? 0.5 : 1}
        stroke="#3e2723"
        strokeWidth={0.1}
        strokeDasharray={nonStructural ? "1.5,0.75" : undefined}
        data-member-type={member.type}
        data-opening-id={member.openingId}
      >
        <title>{`${typeLabel} — ${width.toFixed(2)}" × ${height.toFixed(2)}"`}</title>
      </rect>
      {showAllMeasurements && (
        <text
          x={centerX}
          y={centerY}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={1.8}
          className="member-measurement"
          transform={isVertical ? `rotate(-90 ${centerX} ${centerY})` : undefined}
        >
          {measurementLabel}
        </text>
      )}
    </g>
  );
}
