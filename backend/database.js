import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'congress.db');

let db;

export function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = DELETE');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

export function initDb() {
  const db = getDb();

  db.exec(`
    -- 학회/기관
    CREATE TABLE IF NOT EXISTS societies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      name_en TEXT,
      specialty TEXT,
      website TEXT,
      logo_url TEXT
    );

    -- 학술대회/연수강좌 (= KMA 교육 1건)
    CREATE TABLE IF NOT EXISTS conferences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      society_id INTEGER REFERENCES societies(id),
      eduidx TEXT UNIQUE,
      name TEXT NOT NULL,
      type TEXT,
      start_date TEXT,
      end_date TEXT,
      venue TEXT,
      city TEXT,
      region TEXT,
      status TEXT DEFAULT 'upcoming',
      year INTEGER,
      source_url TEXT,
      -- KMA detail fields
      organizer TEXT,
      keywords TEXT,
      edu_category TEXT,
      expected_attendees INTEGER,
      fee TEXT,
      total_hours TEXT,
      credit INTEGER,
      scraped_at TEXT
    );

    -- 세션/발표 (세부 교육 테이블의 각 행)
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      conference_id INTEGER REFERENCES conferences(id),
      title TEXT NOT NULL,
      topic TEXT,
      category TEXT,
      session_type TEXT,
      date TEXT,
      start_time TEXT,
      end_time TEXT,
      room TEXT
    );

    -- 인물 (강사/좌장)
    CREATE TABLE IF NOT EXISTS persons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      name_en TEXT,
      affiliation TEXT,
      department TEXT,
      specialty TEXT,
      email TEXT,
      UNIQUE(name, affiliation)
    );

    -- 역할 (인물-세션 연결)
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      person_id INTEGER REFERENCES persons(id),
      session_id INTEGER REFERENCES sessions(id),
      role_type TEXT NOT NULL,
      presentation_title TEXT,
      presentation_topic TEXT
    );
  `);

  // Indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_sessions_topic ON sessions(topic);
    CREATE INDEX IF NOT EXISTS idx_sessions_category ON sessions(category);
    CREATE INDEX IF NOT EXISTS idx_sessions_date ON sessions(date);
    CREATE INDEX IF NOT EXISTS idx_roles_person ON roles(person_id);
    CREATE INDEX IF NOT EXISTS idx_roles_session ON roles(session_id);
    CREATE INDEX IF NOT EXISTS idx_conferences_year ON conferences(year);
    CREATE INDEX IF NOT EXISTS idx_conferences_society ON conferences(society_id);
    CREATE INDEX IF NOT EXISTS idx_conferences_eduidx ON conferences(eduidx);
    CREATE INDEX IF NOT EXISTS idx_conferences_keywords ON conferences(keywords);
    CREATE INDEX IF NOT EXISTS idx_persons_name ON persons(name);
    CREATE INDEX IF NOT EXISTS idx_persons_affiliation ON persons(affiliation);
  `);

  return db;
}

export function rebuildFts() {
  // No-op: using LIKE search for MVP instead of FTS5
}
