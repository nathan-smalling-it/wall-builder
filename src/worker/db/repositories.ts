export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface SessionRow {
  token: string;
  user_id: string;
  expires_at: string;
}

export interface ProjectRow {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectSummaryRow extends ProjectRow {
  wall_count: number;
}

export interface WallRow {
  id: string;
  project_id: string;
  name: string;
  sort_order: number;
  length_in_16ths: number;
  height_in_16ths: number;
  stud_size: string;
  oc_spacing_in: number;
  top_plate_mode: string;
  raw_stud_length_16ths: number;
  created_at: string;
  updated_at: string;
}

export interface OpeningRow {
  id: string;
  wall_id: string;
  kind: string;
  position_in_16ths: number;
  rough_width_16ths: number;
  rough_height_16ths: number;
  sill_height_16ths: number | null;
  sort_order: number;
  label: string | null;
  has_structural_header: number;
}

// --- users ---

export async function createUser(db: D1Database, user: { id: string; email: string; passwordHash: string }): Promise<void> {
  await db
    .prepare("INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)")
    .bind(user.id, user.email, user.passwordHash)
    .run();
}

export async function getUserByEmail(db: D1Database, email: string): Promise<UserRow | null> {
  return db.prepare("SELECT * FROM users WHERE email = ?").bind(email).first<UserRow>();
}

export async function getUserById(db: D1Database, id: string): Promise<UserRow | null> {
  return db.prepare("SELECT * FROM users WHERE id = ?").bind(id).first<UserRow>();
}

// --- sessions ---

export async function createSession(db: D1Database, session: { token: string; userId: string; expiresAt: string }): Promise<void> {
  await db
    .prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(session.token, session.userId, session.expiresAt)
    .run();
}

export async function getSession(db: D1Database, token: string): Promise<SessionRow | null> {
  return db.prepare("SELECT * FROM sessions WHERE token = ?").bind(token).first<SessionRow>();
}

export async function deleteSession(db: D1Database, token: string): Promise<void> {
  await db.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
}

// --- projects ---

export async function createProject(db: D1Database, project: { id: string; userId: string; name: string }): Promise<void> {
  await db.prepare("INSERT INTO projects (id, user_id, name) VALUES (?, ?, ?)").bind(project.id, project.userId, project.name).run();
}

export async function listProjectsByUser(db: D1Database, userId: string): Promise<ProjectSummaryRow[]> {
  const { results } = await db
    .prepare(
      `SELECT p.*, (SELECT COUNT(*) FROM walls w WHERE w.project_id = p.id) AS wall_count
       FROM projects p WHERE p.user_id = ? ORDER BY p.updated_at DESC`,
    )
    .bind(userId)
    .all<ProjectSummaryRow>();
  return results;
}

export async function getProjectById(db: D1Database, id: string): Promise<ProjectRow | null> {
  return db.prepare("SELECT * FROM projects WHERE id = ?").bind(id).first<ProjectRow>();
}

export async function updateProjectName(db: D1Database, id: string, name: string): Promise<void> {
  await db.prepare("UPDATE projects SET name = ?, updated_at = datetime('now') WHERE id = ?").bind(name, id).run();
}

export async function deleteProject(db: D1Database, id: string): Promise<void> {
  await db.prepare("DELETE FROM projects WHERE id = ?").bind(id).run();
}

// --- walls ---

export interface NewWall {
  id: string;
  projectId: string;
  name: string;
  lengthIn16: number;
  heightIn16: number;
  studSize: string;
  ocSpacingIn: number;
  topPlateMode: string;
  rawStudLengthIn16: number;
  sortOrder?: number;
}

export async function createWall(db: D1Database, wall: NewWall): Promise<void> {
  await db
    .prepare(
      `INSERT INTO walls (id, project_id, name, sort_order, length_in_16ths, height_in_16ths, stud_size, oc_spacing_in, top_plate_mode, raw_stud_length_16ths)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      wall.id,
      wall.projectId,
      wall.name,
      wall.sortOrder ?? 0,
      wall.lengthIn16,
      wall.heightIn16,
      wall.studSize,
      wall.ocSpacingIn,
      wall.topPlateMode,
      wall.rawStudLengthIn16,
    )
    .run();
}

export async function listWallsByProject(db: D1Database, projectId: string): Promise<WallRow[]> {
  const { results } = await db
    .prepare("SELECT * FROM walls WHERE project_id = ? ORDER BY sort_order ASC, created_at ASC")
    .bind(projectId)
    .all<WallRow>();
  return results;
}

export async function getWallById(db: D1Database, id: string): Promise<WallRow | null> {
  return db.prepare("SELECT * FROM walls WHERE id = ?").bind(id).first<WallRow>();
}

export interface WallPatch {
  name?: string;
  lengthIn16?: number;
  heightIn16?: number;
  studSize?: string;
  ocSpacingIn?: number;
  topPlateMode?: string;
  rawStudLengthIn16?: number;
  sortOrder?: number;
}

const WALL_PATCH_COLUMNS: Record<keyof WallPatch, string> = {
  name: "name",
  lengthIn16: "length_in_16ths",
  heightIn16: "height_in_16ths",
  studSize: "stud_size",
  ocSpacingIn: "oc_spacing_in",
  topPlateMode: "top_plate_mode",
  rawStudLengthIn16: "raw_stud_length_16ths",
  sortOrder: "sort_order",
};

export async function updateWall(db: D1Database, id: string, patch: WallPatch): Promise<void> {
  const sets: string[] = [];
  const values: unknown[] = [];
  for (const key of Object.keys(patch) as Array<keyof WallPatch>) {
    const value = patch[key];
    if (value === undefined) continue;
    sets.push(`${WALL_PATCH_COLUMNS[key]} = ?`);
    values.push(value);
  }
  if (sets.length === 0) return;
  sets.push("updated_at = datetime('now')");
  await db
    .prepare(`UPDATE walls SET ${sets.join(", ")} WHERE id = ?`)
    .bind(...values, id)
    .run();
}

export async function deleteWall(db: D1Database, id: string): Promise<void> {
  await db.prepare("DELETE FROM walls WHERE id = ?").bind(id).run();
}

// --- openings ---

export interface NewOpening {
  id: string;
  wallId: string;
  kind: string;
  positionIn16: number;
  roughWidthIn16: number;
  roughHeightIn16: number;
  sillHeightIn16?: number | null;
  sortOrder?: number;
  label?: string | null;
  hasStructuralHeader?: boolean;
}

export async function createOpening(db: D1Database, opening: NewOpening): Promise<void> {
  await db
    .prepare(
      `INSERT INTO openings (id, wall_id, kind, position_in_16ths, rough_width_16ths, rough_height_16ths, sill_height_16ths, sort_order, label, has_structural_header)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      opening.id,
      opening.wallId,
      opening.kind,
      opening.positionIn16,
      opening.roughWidthIn16,
      opening.roughHeightIn16,
      opening.sillHeightIn16 ?? null,
      opening.sortOrder ?? 0,
      opening.label ?? null,
      (opening.hasStructuralHeader ?? true) ? 1 : 0,
    )
    .run();
}

export async function listOpeningsByWall(db: D1Database, wallId: string): Promise<OpeningRow[]> {
  const { results } = await db
    .prepare("SELECT * FROM openings WHERE wall_id = ? ORDER BY sort_order ASC, position_in_16ths ASC")
    .bind(wallId)
    .all<OpeningRow>();
  return results;
}

export async function getOpeningById(db: D1Database, id: string): Promise<OpeningRow | null> {
  return db.prepare("SELECT * FROM openings WHERE id = ?").bind(id).first<OpeningRow>();
}

export interface OpeningPatch {
  positionIn16?: number;
  roughWidthIn16?: number;
  roughHeightIn16?: number;
  sillHeightIn16?: number | null;
  label?: string | null;
  sortOrder?: number;
  hasStructuralHeader?: boolean;
}

const OPENING_PATCH_COLUMNS: Record<keyof OpeningPatch, string> = {
  positionIn16: "position_in_16ths",
  roughWidthIn16: "rough_width_16ths",
  roughHeightIn16: "rough_height_16ths",
  sillHeightIn16: "sill_height_16ths",
  label: "label",
  sortOrder: "sort_order",
  hasStructuralHeader: "has_structural_header",
};

export async function updateOpening(db: D1Database, id: string, patch: OpeningPatch): Promise<void> {
  const sets: string[] = [];
  const values: unknown[] = [];
  for (const key of Object.keys(patch) as Array<keyof OpeningPatch>) {
    if (!(key in patch)) continue;
    const value = patch[key];
    if (key === "hasStructuralHeader") {
      sets.push(`${OPENING_PATCH_COLUMNS[key]} = ?`);
      values.push(value ? 1 : 0);
      continue;
    }
    sets.push(`${OPENING_PATCH_COLUMNS[key]} = ?`);
    values.push(value === undefined ? null : value);
  }
  if (sets.length === 0) return;
  await db
    .prepare(`UPDATE openings SET ${sets.join(", ")} WHERE id = ?`)
    .bind(...values, id)
    .run();
}

export async function deleteOpening(db: D1Database, id: string): Promise<void> {
  await db.prepare("DELETE FROM openings WHERE id = ?").bind(id).run();
}
