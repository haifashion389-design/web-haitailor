CREATE TABLE catalog (
  id TEXT PRIMARY KEY NOT NULL,
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price INTEGER CHECK (price IS NULL OR price BETWEEN 0 AND 999999999),
  visible INTEGER NOT NULL CHECK (visible IN (0, 1)),
  image_key TEXT,
  revision INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
