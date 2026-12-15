import { getOpeningById, getProjectById, getWallById } from "../db/repositories.js";
import type { OpeningRow, ProjectRow, WallRow } from "../db/repositories.js";

export async function requireOwnedProject(db: D1Database, projectId: string, userId: string): Promise<ProjectRow | null> {
  const project = await getProjectById(db, projectId);
  if (!project || project.user_id !== userId) return null;
  return project;
}

export async function requireOwnedWall(db: D1Database, wallId: string, userId: string): Promise<{ wall: WallRow; project: ProjectRow } | null> {
  const wall = await getWallById(db, wallId);
  if (!wall) return null;
  const project = await requireOwnedProject(db, wall.project_id, userId);
  if (!project) return null;
  return { wall, project };
}

export async function requireOwnedOpening(
  db: D1Database,
  openingId: string,
  userId: string,
): Promise<{ opening: OpeningRow; wall: WallRow; project: ProjectRow } | null> {
  const opening = await getOpeningById(db, openingId);
  if (!opening) return null;
  const owned = await requireOwnedWall(db, opening.wall_id, userId);
  if (!owned) return null;
  return { opening, ...owned };
}
