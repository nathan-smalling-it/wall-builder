import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.js";
import type { ProjectSummary } from "../api/types.js";

export function ProjectsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.listProjects().then(setProjects).catch(() => setProjects([]));
  }, []);

  async function createProject(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setError(null);
    try {
      const { project } = await api.createProject(newName.trim());
      setNewName("");
      navigate(`/projects/${project.id}`);
    } catch {
      setError("Could not create project.");
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <h1>Your projects</h1>
        <div>
          <span className="muted">{user?.email}</span>{" "}
          <button type="button" onClick={() => logout()}>
            Sign out
          </button>
        </div>
      </header>

      <form className="inline-form" onSubmit={createProject}>
        <input placeholder="New project name" value={newName} onChange={(e) => setNewName(e.target.value)} />
        <button type="submit">Create project</button>
      </form>
      {error && <p className="form-error">{error}</p>}

      {projects === null ? (
        <p>Loading…</p>
      ) : projects.length === 0 ? (
        <p className="muted">No projects yet — create one above.</p>
      ) : (
        <ul className="project-list">
          {projects.map((p) => (
            <li key={p.id}>
              <Link to={`/projects/${p.id}`}>{p.name}</Link>
              <span className="muted"> — {p.wallCount} wall{p.wallCount === 1 ? "" : "s"}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
