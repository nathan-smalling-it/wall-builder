import { DimensionLine } from "./DimensionLine.js";
import { FramingMemberRect } from "./FramingMemberRect.js";
import { JointMarkers } from "./JointMarkers.js";
import { MEMBER_COLORS, MEMBER_LABELS } from "./memberStyles.js";
import { OpeningOutline } from "./OpeningOutline.js";
import { ZoomPanControls } from "./ZoomPanControls.js";
import { formatInchesDisplay } from "../../lib/formatInches.js";
import { usePreferences } from "../../preferences/PreferencesContext.js";
import type { FramingMemberJson, MemberType, Opening, Wall } from "../../api/types.js";

const PAD = 12;

export function WallDiagram({ wall, openings, members }: { wall: Wall; openings: Opening[]; members: FramingMemberJson[] }) {
  const { unitDisplay, showJointMarkers } = usePreferences();
  const memberTypesPresent = Array.from(new Set(members.map((m) => m.type))) as MemberType[];

  return (
    <div className="wall-diagram">
      <p className="wall-diagram-disclaimer">
        This layout is a planning aid, not a substitute for structural engineering or local building code review. Header sizes
        use a simplified rule-of-thumb span table.
      </p>
      <ZoomPanControls>
        <svg
          viewBox={`${-PAD} ${-PAD} ${wall.lengthIn + PAD * 2} ${wall.heightIn + PAD * 2}`}
          width="100%"
          role="img"
          aria-label={`Wall framing diagram for ${wall.name}`}
        >
          {members.map((member, i) => (
            <FramingMemberRect key={i} member={member} wallHeightIn={wall.heightIn} />
          ))}
          {openings.map((opening) => (
            <OpeningOutline key={opening.id} opening={opening} wallHeightIn={wall.heightIn} />
          ))}
          {showJointMarkers && <JointMarkers members={members} studSize={wall.studSize} wallHeightIn={wall.heightIn} />}
          <DimensionLine x1={0} y1={wall.heightIn + PAD / 2} x2={wall.lengthIn} y2={wall.heightIn + PAD / 2} label={formatInchesDisplay(wall.lengthIn, unitDisplay)} />
          <DimensionLine x1={-PAD / 2} y1={wall.heightIn} x2={-PAD / 2} y2={0} label={formatInchesDisplay(wall.heightIn, unitDisplay)} />
        </svg>
      </ZoomPanControls>
      <ul className="wall-diagram-legend">
        {memberTypesPresent.map((type) => (
          <li key={type}>
            <span className="legend-swatch" style={{ backgroundColor: MEMBER_COLORS[type] }} />
            {MEMBER_LABELS[type]}
          </li>
        ))}
      </ul>
    </div>
  );
}
