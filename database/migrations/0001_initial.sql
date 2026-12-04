CREATE TABLE IF NOT EXISTS invitations (
  id TEXT PRIMARY KEY CHECK(length(id) = 32),
  sender_name TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  message TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en' CHECK(language IN ('en','fr','mg')),
  theme TEXT NOT NULL DEFAULT 'sweet' CHECK(theme IN ('sweet','modern','letter')),
  country TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  venue TEXT NOT NULL DEFAULT '',
  suggested_date TEXT NOT NULL DEFAULT '',
  suggested_time TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive','deleted')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS invitations_status_created ON invitations(status, created_at);
CREATE TABLE IF NOT EXISTS invitation_secrets (
  invitation_id TEXT PRIMARY KEY REFERENCES invitations(id) ON DELETE CASCADE,
  management_token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS responses (
  invitation_id TEXT PRIMARY KEY REFERENCES invitations(id) ON DELETE CASCADE,
  answer TEXT NOT NULL CHECK(answer IN ('yes','no')),
  selected_date TEXT NOT NULL DEFAULT '',
  selected_time TEXT NOT NULL DEFAULT '',
  selected_location TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
