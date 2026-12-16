import { ApiError } from "./types.js";
import type { Opening, Project, ProjectSummary, User, WallWithLayout } from "./types.js";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...init?.headers },
    ...init,
  });

  if (res.status === 204) return undefined as T;

  const body = await res.json().catch(() => null);

  if (!res.ok) {
    const message = (body && (body.error as string)) ?? `Request failed with status ${res.status}`;
    throw new ApiError(res.status, message, body?.errors);
  }

  return body as T;
}

export const api = {
  register: (email: string, password: string) => request<{ user: User }>("/auth/register", { method: "POST", body: JSON.stringify({ email, password }) }),
  login: (email: string, password: string) => request<{ user: User }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  logout: () => request<void>("/auth/logout", { method: "POST" }),
  me: () => request<{ user: User }>("/auth/me"),

  listProjects: () => request<ProjectSummary[]>("/projects"),
  createProject: (name: string) => request<{ project: Project }>("/projects", { method: "POST", body: JSON.stringify({ name }) }),
  getProject: (projectId: string) => request<{ project: Project; walls: WallWithLayout["wall"][] }>(`/projects/${projectId}`),
  renameProject: (projectId: string, name: string) => request<{ project: Project }>(`/projects/${projectId}`, { method: "PATCH", body: JSON.stringify({ name }) }),
  deleteProject: (projectId: string) => request<void>(`/projects/${projectId}`, { method: "DELETE" }),

  listWalls: (projectId: string) => request<WallWithLayout[]>(`/projects/${projectId}/walls`),
  createWall: (
    projectId: string,
    input: { name: string; lengthIn: number; heightIn: number; studSize: string; ocSpacingIn: number; topPlateMode: string; rawStudLengthIn?: number },
  ) => request<WallWithLayout>(`/projects/${projectId}/walls`, { method: "POST", body: JSON.stringify(input) }),
  getWall: (wallId: string) => request<WallWithLayout>(`/walls/${wallId}`),
  updateWall: (wallId: string, patch: Record<string, unknown>) => request<WallWithLayout>(`/walls/${wallId}`, { method: "PATCH", body: JSON.stringify(patch) }),
  deleteWall: (wallId: string) => request<void>(`/walls/${wallId}`, { method: "DELETE" }),

  createOpening: (
    wallId: string,
    input: {
      kind: string;
      positionIn: number;
      roughWidthIn: number;
      roughHeightIn: number;
      sillHeightIn?: number;
      label?: string;
      hasStructuralHeader?: boolean;
    },
  ) => request<{ opening: Opening; layout: WallWithLayout["layout"] }>(`/walls/${wallId}/openings`, { method: "POST", body: JSON.stringify(input) }),
  updateOpening: (openingId: string, patch: Record<string, unknown>) =>
    request<{ opening: Opening; layout: WallWithLayout["layout"] }>(`/openings/${openingId}`, { method: "PATCH", body: JSON.stringify(patch) }),
  deleteOpening: (openingId: string) => request<{ layout: WallWithLayout["layout"] }>(`/openings/${openingId}`, { method: "DELETE" }),
};
