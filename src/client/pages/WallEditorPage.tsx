import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { computeWallLayout, fromSixteenths, FramingValidationError, toSixteenths } from "framing-engine";
import type { OcSpacing, OpeningInput, StudSize, TopPlateMode, WallInput } from "framing-engine";
import { api } from "../api/client.js";
import { ApiError } from "../api/types.js";
import type { FramingMemberJson, LayoutJson, Opening, ValidationIssue, Wall } from "../api/types.js";
import { WallDiagram } from "../components/wall-diagram/WallDiagram.js";
import { OpeningForm } from "../components/OpeningForm.js";
import { MaterialsListPanel } from "../components/MaterialsListPanel.js";

function openingToEngineInput(o: Opening): OpeningInput {
  return {
    id: o.id,
    kind: o.kind,
    positionIn16: toSixteenths(o.positionIn),
    roughWidthIn16: toSixteenths(o.roughWidthIn),
    roughHeightIn16: toSixteenths(o.roughHeightIn),
    sillHeightIn16: o.sillHeightIn != null ? toSixteenths(o.sillHeightIn) : undefined,
    label: o.label ?? undefined,
    hasStructuralHeader: o.hasStructuralHeader,
  };
}

const RAW_STUD_LENGTH_PRESETS = [
  { valueIn: 92.625, label: "8' precut (92-5/8\")" },
  { valueIn: 96, label: "8' raw stock" },
  { valueIn: 104.625, label: "9' precut" },
  { valueIn: 116.625, label: "10' precut" },
  { valueIn: 144, label: "12' raw stock" },
];

export function WallEditorPage() {
  const { wallId } = useParams<{ wallId: string }>();
  const [wall, setWall] = useState<Wall | null>(null);
  const [openings, setOpenings] = useState<Opening[]>([]);
  const [serverLayout, setServerLayout] = useState<LayoutJson | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [draft, setDraft] = useState<{
    name: string;
    lengthIn: number;
    heightIn: number;
    studSize: StudSize;
    ocSpacingIn: OcSpacing;
    topPlateMode: TopPlateMode;
    rawStudLengthIn: number;
  } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!wallId) return;
    api
      .getWall(wallId)
      .then((res) => {
        setWall(res.wall);
        setOpenings(res.openings);
        setServerLayout(res.layout);
        setDraft({
          name: res.wall.name,
          lengthIn: res.wall.lengthIn,
          heightIn: res.wall.heightIn,
          studSize: res.wall.studSize,
          ocSpacingIn: res.wall.ocSpacingIn,
          topPlateMode: res.wall.topPlateMode,
          rawStudLengthIn: res.wall.rawStudLengthIn,
        });
      })
      .catch(() => setLoadError("Could not load this wall."));
  }, [wallId]);

  const live = useMemo(() => {
    if (!draft) return null;
    const wallInput: WallInput = {
      lengthIn16: toSixteenths(draft.lengthIn),
      heightIn16: toSixteenths(draft.heightIn),
      studSize: draft.studSize,
      ocSpacingIn: draft.ocSpacingIn,
      topPlateMode: draft.topPlateMode,
    };
    try {
      const layout = computeWallLayout(wallInput, openings.map(openingToEngineInput));
      const members: FramingMemberJson[] = layout.members.map((m) => ({
        type: m.type,
        x0In: fromSixteenths(m.x0In16),
        x1In: fromSixteenths(m.x1In16),
        y0In: fromSixteenths(m.y0In16),
        y1In: fromSixteenths(m.y1In16),
        openingId: m.openingId,
        headerInfo: m.headerInfo,
      }));
      return { members, warnings: layout.warnings as ValidationIssue[], errors: undefined as ValidationIssue[] | undefined };
    } catch (err) {
      if (err instanceof FramingValidationError) {
        return { members: [], warnings: [], errors: err.issues };
      }
      throw err;
    }
  }, [draft, openings]);

  async function saveWallChanges(e: FormEvent) {
    e.preventDefault();
    if (!wallId || !draft) return;
    setSaveError(null);
    setSaving(true);
    try {
      const res = await api.updateWall(wallId, draft);
      setWall(res.wall);
      setOpenings(res.openings);
      setServerLayout(res.layout);
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteWall() {
    if (!wallId) return;
    if (!confirm("Delete this wall? This cannot be undone.")) return;
    await api.deleteWall(wallId);
    history.back();
  }

  function onOpeningsChanged(nextOpenings: Opening[], layout: LayoutJson) {
    setOpenings(nextOpenings);
    setServerLayout(layout);
  }

  if (loadError) return <p className="form-error">{loadError}</p>;
  if (!wall || !draft) return <p>Loading…</p>;

  const diagramLayout = live?.errors ? serverLayout : live;

  return (
    <div className="page">
      <header className="page-header">
        <h1>{wall.name}</h1>
        <div>
          <Link to={`/projects/${wall.projectId}`}>Back to project</Link>{" "}
          <button type="button" onClick={deleteWall}>
            Delete wall
          </button>
        </div>
      </header>

      <div className="wall-editor-layout">
        <div className="wall-editor-form">
          <h2>Wall dimensions</h2>
          <form onSubmit={saveWallChanges}>
            <label>
              Name
              <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
            </label>
            <label>
              Length (in)
              <input
                type="number"
                min={1}
                step={0.0625}
                value={draft.lengthIn}
                onChange={(e) => setDraft({ ...draft, lengthIn: Number(e.target.value) })}
              />
            </label>
            <label>
              Height (in)
              <input
                type="number"
                min={1}
                step={0.0625}
                value={draft.heightIn}
                onChange={(e) => setDraft({ ...draft, heightIn: Number(e.target.value) })}
              />
            </label>
            <label>
              Stud size
              <select value={draft.studSize} onChange={(e) => setDraft({ ...draft, studSize: e.target.value as StudSize })}>
                <option value="2x4">2x4</option>
                <option value="2x6">2x6</option>
              </select>
            </label>
            <label>
              Stud spacing (OC)
              <select value={draft.ocSpacingIn} onChange={(e) => setDraft({ ...draft, ocSpacingIn: Number(e.target.value) as OcSpacing })}>
                <option value={16}>16" (default)</option>
                <option value={12}>12"</option>
                <option value={24}>24"</option>
              </select>
            </label>
            <label>
              Top plate
              <select value={draft.topPlateMode} onChange={(e) => setDraft({ ...draft, topPlateMode: e.target.value as TopPlateMode })}>
                <option value="double">Double</option>
                <option value="single">Single</option>
              </select>
            </label>
            <label>
              Raw stud length (in)
              <input
                type="number"
                min={24}
                step={0.0625}
                list="raw-stud-length-presets"
                value={draft.rawStudLengthIn}
                onChange={(e) => setDraft({ ...draft, rawStudLengthIn: Number(e.target.value) })}
              />
              <datalist id="raw-stud-length-presets">
                {RAW_STUD_LENGTH_PRESETS.map((preset) => (
                  <option key={preset.valueIn} value={preset.valueIn} label={preset.label} />
                ))}
              </datalist>
            </label>

            {live?.errors && (
              <ul className="form-error">
                {live.errors.map((issue) => (
                  <li key={issue.code + issue.field}>{issue.message}</li>
                ))}
              </ul>
            )}
            {saveError && <p className="form-error">{saveError}</p>}

            <button type="submit" disabled={saving || !!live?.errors}>
              Save changes
            </button>
          </form>

          <h2>Openings</h2>
          <OpeningForm wallId={wall.id} openings={openings} onChange={onOpeningsChanged} />
        </div>

        <div className="wall-editor-diagram">
          {diagramLayout ? (
            <WallDiagram wall={{ ...wall, ...draft }} openings={openings} members={diagramLayout.members} />
          ) : (
            <p className="muted">Fix the errors above to preview the diagram.</p>
          )}
          {live?.warnings && live.warnings.length > 0 && (
            <ul className="form-warning">
              {live.warnings.map((w) => (
                <li key={w.code + w.field}>{w.message}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {diagramLayout && <MaterialsListPanel wall={{ ...wall, ...draft }} members={diagramLayout.members} />}
    </div>
  );
}
