import { fromSixteenths, PLATE_THICKNESS_IN16 } from "framing-engine";
import type { Opening } from "../../api/types.js";

const PLATE_THICKNESS_IN = fromSixteenths(PLATE_THICKNESS_IN16);

export function OpeningOutline({ opening, wallHeightIn }: { opening: Opening; wallHeightIn: number }) {
  const voidBottomIn = opening.kind === "door" ? PLATE_THICKNESS_IN : (opening.sillHeightIn ?? 0) + PLATE_THICKNESS_IN;
  const voidTopIn = voidBottomIn + opening.roughHeightIn;
  const svgY = wallHeightIn - voidTopIn;
  const centerX = opening.positionIn + opening.roughWidthIn / 2;
  const centerY = svgY + opening.roughHeightIn / 2;

  return (
    <g>
      <rect
        x={opening.positionIn}
        y={svgY}
        width={opening.roughWidthIn}
        height={opening.roughHeightIn}
        fill="#e3f2fd"
        fillOpacity={0.5}
        stroke="#1565c0"
        strokeDasharray="2,1.5"
        strokeWidth={0.2}
      />
      <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="middle" fontSize={3} fill="#0d47a1">
        {opening.label || (opening.kind === "door" ? "Door" : "Window")}
      </text>
    </g>
  );
}
