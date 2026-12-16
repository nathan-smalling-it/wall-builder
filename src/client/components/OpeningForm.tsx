import { useState, type FormEvent } from "react";
import { api } from "../api/client.js";
import { ApiError } from "../api/types.js";
import type { LayoutJson, Opening, OpeningKind } from "../api/types.js";

interface Draft {
  kind: OpeningKind;
  positionIn: number;
  roughWidthIn: number;
  roughHeightIn: number;
  sillHeightIn: number;
  label: string;
  hasStructuralHeader: boolean;
}

const BLANK_DRAFT: Draft = { kind: "door", positionIn: 12, roughWidthIn: 34, roughHeightIn: 82, sillHeightIn: 30, label: "", hasStructuralHeader: true };

export function OpeningForm({ wallId, openings, onChange }: { wallId: string; openings: Opening[]; onChange: (openings: Opening[], layout: LayoutJson) => void }) {
  const [newDraft, setNewDraft] = useState<Draft>(BLANK_DRAFT);
  const [newError, setNewError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Draft | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  async function addOpening(e: FormEvent) {
    e.preventDefault();
    setNewError(null);
    try {
      const res = await api.createOpening(wallId, {
        kind: newDraft.kind,
        positionIn: newDraft.positionIn,
        roughWidthIn: newDraft.roughWidthIn,
        roughHeightIn: newDraft.roughHeightIn,
        sillHeightIn: newDraft.kind === "window" ? newDraft.sillHeightIn : undefined,
        label: newDraft.label || undefined,
        hasStructuralHeader: newDraft.hasStructuralHeader,
      });
      onChange([...openings, res.opening], res.layout);
      setNewDraft(BLANK_DRAFT);
    } catch (err) {
      setNewError(err instanceof ApiError ? err.message : "Could not add opening.");
    }
  }

  function startEdit(o: Opening) {
    setEditingId(o.id);
    setEditError(null);
    setEditDraft({
      kind: o.kind,
      positionIn: o.positionIn,
      roughWidthIn: o.roughWidthIn,
      roughHeightIn: o.roughHeightIn,
      sillHeightIn: o.sillHeightIn ?? 30,
      label: o.label ?? "",
      hasStructuralHeader: o.hasStructuralHeader,
    });
  }

  async function saveEdit(e: FormEvent, id: string) {
    e.preventDefault();
    if (!editDraft) return;
    setEditError(null);
    try {
      const res = await api.updateOpening(id, {
        positionIn: editDraft.positionIn,
        roughWidthIn: editDraft.roughWidthIn,
        roughHeightIn: editDraft.roughHeightIn,
        sillHeightIn: editDraft.kind === "window" ? editDraft.sillHeightIn : null,
        label: editDraft.label || null,
        hasStructuralHeader: editDraft.hasStructuralHeader,
      });
      onChange(
        openings.map((o) => (o.id === id ? res.opening : o)),
        res.layout,
      );
      setEditingId(null);
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : "Could not save opening.");
    }
  }

  async function removeOpening(id: string) {
    if (!confirm("Remove this opening?")) return;
    const res = await api.deleteOpening(id);
    onChange(
      openings.filter((o) => o.id !== id),
      res.layout,
    );
  }

  return (
    <div className="opening-form">
      <ul className="opening-list">
        {openings.map((o) =>
          editingId === o.id && editDraft ? (
            <li key={o.id}>
              <form className="inline-form" onSubmit={(e) => saveEdit(e, o.id)}>
                <input placeholder="Label" value={editDraft.label} onChange={(e) => setEditDraft({ ...editDraft, label: e.target.value })} />
                <input type="number" step={0.0625} value={editDraft.positionIn} onChange={(e) => setEditDraft({ ...editDraft, positionIn: Number(e.target.value) })} title="Position from wall start" />
                <input type="number" step={0.0625} value={editDraft.roughWidthIn} onChange={(e) => setEditDraft({ ...editDraft, roughWidthIn: Number(e.target.value) })} title="Rough width" />
                <input type="number" step={0.0625} value={editDraft.roughHeightIn} onChange={(e) => setEditDraft({ ...editDraft, roughHeightIn: Number(e.target.value) })} title="Rough height" />
                {o.kind === "window" && (
                  <input type="number" step={0.0625} value={editDraft.sillHeightIn} onChange={(e) => setEditDraft({ ...editDraft, sillHeightIn: Number(e.target.value) })} title="Sill height" />
                )}
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={!editDraft.hasStructuralHeader}
                    onChange={(e) => setEditDraft({ ...editDraft, hasStructuralHeader: !e.target.checked })}
                  />
                  No structural header (non load-bearing)
                </label>
                <button type="submit">Save</button>
                <button type="button" onClick={() => setEditingId(null)}>
                  Cancel
                </button>
              </form>
              {editError && <p className="form-error">{editError}</p>}
            </li>
          ) : (
            <li key={o.id}>
              <strong>{o.kind === "door" ? "Door" : "Window"}</strong> {o.label ? `"${o.label}"` : ""} — at {o.positionIn}", {o.roughWidthIn}"×{o.roughHeightIn}"
              {o.kind === "window" ? `, sill ${o.sillHeightIn}"` : ""}
              {!o.hasStructuralHeader && " (no structural header)"}
              <button type="button" onClick={() => startEdit(o)}>
                Edit
              </button>
              <button type="button" onClick={() => removeOpening(o.id)}>
                Remove
              </button>
            </li>
          ),
        )}
      </ul>

      <form className="inline-form" onSubmit={addOpening}>
        <select value={newDraft.kind} onChange={(e) => setNewDraft({ ...newDraft, kind: e.target.value as OpeningKind })}>
          <option value="door">Door</option>
          <option value="window">Window</option>
        </select>
        <input placeholder="Label (optional)" value={newDraft.label} onChange={(e) => setNewDraft({ ...newDraft, label: e.target.value })} />
        <input type="number" step={0.0625} value={newDraft.positionIn} onChange={(e) => setNewDraft({ ...newDraft, positionIn: Number(e.target.value) })} title="Position from wall start" />
        <input type="number" step={0.0625} value={newDraft.roughWidthIn} onChange={(e) => setNewDraft({ ...newDraft, roughWidthIn: Number(e.target.value) })} title="Rough width" />
        <input type="number" step={0.0625} value={newDraft.roughHeightIn} onChange={(e) => setNewDraft({ ...newDraft, roughHeightIn: Number(e.target.value) })} title="Rough height" />
        {newDraft.kind === "window" && (
          <input type="number" step={0.0625} value={newDraft.sillHeightIn} onChange={(e) => setNewDraft({ ...newDraft, sillHeightIn: Number(e.target.value) })} title="Sill height" />
        )}
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={!newDraft.hasStructuralHeader}
            onChange={(e) => setNewDraft({ ...newDraft, hasStructuralHeader: !e.target.checked })}
          />
          No structural header (non load-bearing)
        </label>
        <button type="submit">Add opening</button>
      </form>
      {newError && <p className="form-error">{newError}</p>}
    </div>
  );
}
