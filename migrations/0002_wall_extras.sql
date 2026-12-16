ALTER TABLE walls ADD COLUMN raw_stud_length_16ths INTEGER NOT NULL DEFAULT 1536; -- 96" = 8' raw stock
ALTER TABLE openings ADD COLUMN has_structural_header INTEGER NOT NULL DEFAULT 1;
