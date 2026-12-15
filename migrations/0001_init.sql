CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_sessions_user ON sessions(user_id);

CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_projects_user ON projects(user_id);

CREATE TABLE walls (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  length_in_16ths INTEGER NOT NULL,
  height_in_16ths INTEGER NOT NULL,
  stud_size TEXT NOT NULL DEFAULT '2x4',
  oc_spacing_in INTEGER NOT NULL DEFAULT 16,
  top_plate_mode TEXT NOT NULL DEFAULT 'double',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_walls_project ON walls(project_id);

CREATE TABLE openings (
  id TEXT PRIMARY KEY,
  wall_id TEXT NOT NULL REFERENCES walls(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  position_in_16ths INTEGER NOT NULL,
  rough_width_16ths INTEGER NOT NULL,
  rough_height_16ths INTEGER NOT NULL,
  sill_height_16ths INTEGER,
  sort_order INTEGER NOT NULL DEFAULT 0,
  label TEXT
);
CREATE INDEX idx_openings_wall ON openings(wall_id);
