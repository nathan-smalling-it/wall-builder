import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import { ApiError } from "../api/types.js";
import type { Project, Wall } from "../api/types.js";

export function ProjectPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [walls, setWalls] = useState<Wall[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("New wall");
  const [lengthIn, setLengthIn] = useState(120);
  const [heightIn, setHeightIn] = useState(96);
  const [studSize, setStudSize] = useState("2x4");
  const [ocSpacingIn, setOcSpacingIn] = useState(16);
  const [topPlateMode, setTopPlateMode] = useState("double");

  useEffect(() => {
    if (!projectId) return;
    api
      .getProject(projectId)
      .then((res) => {
        setProject(res.project);
        setWalls(res.walls);
      })
      .catch(() => setError("Could not load project."));
  }, [projectId]);

  async function createWall(e: FormEvent) {
    e.preventDefault();
    if (!projectId) return;
    setError(null);
    try {
      const res = await api.createWall(projectId, { name, lengthIn, heightIn, studSize, ocSpacingIn, topPlateMode });
      navigate(`/walls/${res.wall.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create wall.");
    }
  }

  async function deleteProjectAndGoBack() {
    if (!projectId) return;
    if (!confirm("Delete this project and all its walls? This cannot be undone.")) return;
    await api.deleteProject(projectId);
    navigate("/projects");
  }

  return (
    <div className="page">
      <header className="page-header">
        <h1>{project?.name ?? "…"}</h1>
        <div>
          <Link to="/projects">All projects</Link>{" "}
          <button type="button" onClick={deleteProjectAndGoBack}>
            Delete project
          </button>
        </div>
      </header>

      {walls === null ? (
        <p>Loading…</p>
      ) : walls.length === 0 ? (
        <p className="muted">No walls yet — add one below.</p>
      ) : (
        <ul className="wall-list">
          {walls.map((w) => (
            <li key={w.id}>
              <Link to={`/walls/${w.id}`}>{w.name}</Link>
              <span className="muted">
                {" "}
                — {w.lengthIn}" × {w.heightIn}", {w.ocSpacingIn}" OC, {w.studSize}
              </span>
            </li>
          ))}
        </ul>
      )}

      <h2>Add a wall</h2>
      <form className="wall-form" onSubmit={createWall}>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label>
          Length (in)
          <input type="number" min={1} step={0.0625} value={lengthIn} onChange={(e) => setLengthIn(Number(e.target.value))} required />
        </label>
        <label>
          Height (in)
          <input type="number" min={1} step={0.0625} value={heightIn} onChange={(e) => setHeightIn(Number(e.target.value))} required />
        </label>
        <label>
          Stud size
          <select value={studSize} onChange={(e) => setStudSize(e.target.value)}>
            <option value="2x4">2x4</option>
            <option value="2x6">2x6</option>
          </select>
        </label>
        <label>
          Stud spacing (OC)
          <select value={ocSpacingIn} onChange={(e) => setOcSpacingIn(Number(e.target.value))}>
            <option value={16}>16" (default)</option>
            <option value={12}>12"</option>
            <option value={24}>24"</option>
          </select>
        </label>
        <label>
          Top plate
          <select value={topPlateMode} onChange={(e) => setTopPlateMode(e.target.value)}>
            <option value="double">Double</option>
            <option value="single">Single</option>
          </select>
        </label>
        {error && <p className="form-error">{error}</p>}
        <button type="submit">Create wall</button>
      </form>
    </div>
  );
}
