#!/usr/bin/env node
/**
 * Import scraped KMA detail data (JSON) into congress.db
 *
 * Usage:
 *   node import_scraped.js                                    # Import all kma_details_*.json
 *   node import_scraped.js scrapers/data/kma_details_2024.json   # Specific file
 *
 * Reads: kma_details_YYYY.json (full detail data with sessions)
 * Writes: congress.db (societies, conferences, sessions, persons, roles)
 */

import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { romanizeKoreanName } from './korean_romanize.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'congress.db');
const DATA_DIR = path.join(__dirname, 'scrapers', 'data');

// Normalize org names
const ORG_NORMALIZE = {
  '대한비뇨의학회(19.2 명칭변경 대한비뇨기과학회)': '대한비뇨의학회',
  '대한결핵협회(기관명 변경 20.1.1)': '대한결핵협회',
  '한국피부비만성형학회(2017.12명칭변경)': '한국피부비만성형학회',
  '대한소아청소년과학회(19.3 명칭변경 대한소아과학회)': '대한소아청소년과학회',
  '대한종양내과학회(17.5 명칭변경 한국임상암학회)': '대한종양내과학회',
};

function normalizeOrg(name) {
  return ORG_NORMALIZE[name] || name;
}

function initSchema(db) {
  db.pragma('journal_mode = DELETE');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS societies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      name_en TEXT,
      specialty TEXT,
      website TEXT,
      logo_url TEXT
    );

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
      status TEXT DEFAULT 'past',
      year INTEGER,
      source_url TEXT,
      organizer TEXT,
      keywords TEXT,
      edu_category TEXT,
      expected_attendees INTEGER,
      fee TEXT,
      total_hours TEXT,
      credit INTEGER,
      scraped_at TEXT
    );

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

    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      person_id INTEGER REFERENCES persons(id),
      session_id INTEGER REFERENCES sessions(id),
      role_type TEXT NOT NULL,
      presentation_title TEXT,
      presentation_topic TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_topic ON sessions(topic);
    CREATE INDEX IF NOT EXISTS idx_sessions_date ON sessions(date);
    CREATE INDEX IF NOT EXISTS idx_roles_person ON roles(person_id);
    CREATE INDEX IF NOT EXISTS idx_roles_session ON roles(session_id);
    CREATE INDEX IF NOT EXISTS idx_conferences_year ON conferences(year);
    CREATE INDEX IF NOT EXISTS idx_conferences_society ON conferences(society_id);
    CREATE INDEX IF NOT EXISTS idx_conferences_eduidx ON conferences(eduidx);
    CREATE INDEX IF NOT EXISTS idx_conferences_keywords ON conferences(keywords);
    CREATE INDEX IF NOT EXISTS idx_persons_name ON persons(name);
  `);
}

function importDetailFile(db, filePath) {
  console.log(`\nImporting: ${path.basename(filePath)}`);

  const raw = fs.readFileSync(filePath, 'utf-8');
  const events = JSON.parse(raw);
  if (!events.length) {
    console.log('  (empty, skipping)');
    return { conferences: 0, sessions: 0, persons: 0, roles: 0 };
  }

  const stats = { conferences: 0, sessions: 0, persons: 0, roles: 0, skipped: 0 };

  // Prepared statements
  const stmts = {
    findSociety: db.prepare('SELECT id FROM societies WHERE name = ?'),
    insertSociety: db.prepare('INSERT OR IGNORE INTO societies (name) VALUES (?)'),

    findConf: db.prepare('SELECT id FROM conferences WHERE eduidx = ?'),
    insertConf: db.prepare(`
      INSERT INTO conferences (
        society_id, eduidx, name, type, start_date, end_date, venue, city,
        region, year, source_url, organizer, keywords, edu_category,
        expected_attendees, fee, total_hours, credit, scraped_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `),

    insertSession: db.prepare(`
      INSERT INTO sessions (conference_id, title, topic, category, session_type, date, start_time, end_time)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `),

    findPerson: db.prepare('SELECT id FROM persons WHERE name = ? AND affiliation = ?'),
    insertPerson: db.prepare('INSERT OR IGNORE INTO persons (name, affiliation) VALUES (?, ?)'),
    getPersonId: db.prepare('SELECT id FROM persons WHERE name = ? AND affiliation = ?'),

    insertRole: db.prepare(`
      INSERT INTO roles (person_id, session_id, role_type, presentation_title)
      VALUES (?, ?, ?, ?)
    `),
  };

  const transaction = db.transaction(() => {
    for (const event of events) {
      // Skip if already imported
      if (stmts.findConf.get(event.eduidx)) {
        stats.skipped++;
        continue;
      }

      const org = normalizeOrg(event.organization || '');
      if (!org) continue;

      // Society
      stmts.insertSociety.run(org);
      const society = stmts.findSociety.get(org);
      if (!society) continue;

      // Year
      const year = event.date ? parseInt(event.date.substring(0, 4)) : 0;
      if (!year) continue;

      // City from venue (extract first 2-3 chars of city name)
      const venue = event.venue || event.listing_location || '';
      const city = event.region || '';

      // Edu category (combine non-empty categories)
      const eduCats = [
        event.edu_category,
        event.edu_category_basic,
        event.edu_category_social,
        event.edu_category_policy,
      ].filter(c => c && c !== '선택항목 없음').join(', ');

      // Insert conference
      const confResult = stmts.insertConf.run(
        society.id,
        event.eduidx,
        event.title || '(제목 없음)',
        'education',
        event.date, event.date,
        venue, city, event.region || '',
        year,
        `https://edu.kma.org/edu/schedule_view?eduidx=${event.eduidx}`,
        event.organizer || '',
        event.keywords || '',
        eduCats,
        event.expected_attendees_num || 0,
        event.fee || '',
        event.total_hours || '',
        event.credit_num || 0,
        new Date().toISOString()
      );
      const confId = confResult.lastInsertRowid;
      stats.conferences++;

      // Sessions and speakers
      for (const sess of (event.sessions || [])) {
        // Parse time
        let startTime = '', endTime = '';
        if (sess.time) {
          const parts = sess.time.split('~');
          startTime = (parts[0] || '').trim();
          endTime = (parts[1] || '').trim();
        }

        // Session date
        let sessDate = event.date;
        if (sess.date && sess.date.match(/^\d{2}-\d{2}$/)) {
          sessDate = `${year}-${sess.date}`;
        }

        // Insert session
        const sessResult = stmts.insertSession.run(
          confId,
          sess.title || event.title,
          sess.topic || '',
          eduCats,
          sess.type || 'lecture',
          sessDate,
          startTime, endTime
        );
        const sessId = sessResult.lastInsertRowid;
        stats.sessions++;

        // Person
        if (!sess.speaker || sess.speaker === '-' || sess.speaker === '') continue;

        const affiliation = sess.affiliation || '';
        stmts.insertPerson.run(sess.speaker, affiliation);
        const person = stmts.getPersonId.get(sess.speaker, affiliation);
        if (!person) continue;
        stats.persons++;

        // Role
        stmts.insertRole.run(
          person.id, sessId, 'speaker', sess.title || ''
        );
        stats.roles++;
      }
    }
  });

  transaction();

  console.log(`  +${stats.conferences} conferences, +${stats.sessions} sessions, +${stats.persons} persons, +${stats.roles} roles (skipped: ${stats.skipped})`);
  return stats;
}

function main() {
  // Fresh DB or append
  const freshDb = process.argv.includes('--fresh');
  if (freshDb && fs.existsSync(DB_PATH)) {
    fs.unlinkSync(DB_PATH);
    console.log('Deleted existing DB for fresh import');
  }

  const db = new Database(DB_PATH);
  initSchema(db);

  console.log('Congress Analysis - Data Import v2');
  console.log('=' .repeat(60));

  const fileArgs = process.argv.slice(2).filter(a => !a.startsWith('--'));

  let files = [];
  if (fileArgs.length > 0) {
    files = fileArgs;
  } else {
    // Auto-detect detail files — prefer _full versions over originals
    if (fs.existsSync(DATA_DIR)) {
      const allFiles = fs.readdirSync(DATA_DIR)
        .filter(f => f.startsWith('kma_details_') && f.endsWith('.json'))
        .sort();
      // For each year, prefer _full file if it exists
      const yearFiles = new Map();
      for (const f of allFiles) {
        const m = f.match(/kma_details_(\d{4})(_full)?\.json/);
        if (!m) { yearFiles.set(f, f); continue; } // non-year files
        const year = m[1];
        const isFull = !!m[2];
        if (isFull || !yearFiles.has(year)) {
          yearFiles.set(year, f);
        }
      }
      files = [...yearFiles.values()]
        .sort()
        .map(f => path.join(DATA_DIR, f));
    }
  }

  if (files.length === 0) {
    console.log('No detail files found. Run kma_detail_scraper.py first.');
    process.exit(1);
  }

  console.log(`Files to import: ${files.length}`);

  const totals = { conferences: 0, sessions: 0, persons: 0, roles: 0 };

  for (const file of files) {
    const stats = importDetailFile(db, file);
    totals.conferences += stats.conferences;
    totals.sessions += stats.sessions;
    totals.persons += stats.persons;
    totals.roles += stats.roles;
  }

  // Populate name_en for Korean names that don't have it yet
  console.log('\nPopulating name_en (romanization)...');
  const needNameEn = db.prepare(
    "SELECT id, name FROM persons WHERE name_en IS NULL AND name GLOB '*[가-힣]*'"
  ).all();
  const updateNameEn = db.prepare('UPDATE persons SET name_en = ? WHERE id = ?');
  let nameEnCount = 0;
  const nameEnTx = db.transaction(() => {
    for (const p of needNameEn) {
      const variants = romanizeKoreanName(p.name);
      if (variants.length > 0) {
        // Pick the most standard romanization (first variant)
        updateNameEn.run(variants[0], p.id);
        nameEnCount++;
      }
    }
  });
  nameEnTx();
  console.log(`  Updated ${nameEnCount} / ${needNameEn.length} persons with name_en`);

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('IMPORT SUMMARY');
  console.log(`  New conferences: ${totals.conferences}`);
  console.log(`  New sessions: ${totals.sessions}`);
  console.log(`  New persons: ${totals.persons}`);
  console.log(`  New roles: ${totals.roles}`);

  // DB totals
  const counts = {
    societies: db.prepare('SELECT COUNT(*) as c FROM societies').get().c,
    conferences: db.prepare('SELECT COUNT(*) as c FROM conferences').get().c,
    sessions: db.prepare('SELECT COUNT(*) as c FROM sessions').get().c,
    persons: db.prepare('SELECT COUNT(*) as c FROM persons').get().c,
    roles: db.prepare('SELECT COUNT(*) as c FROM roles').get().c,
  };
  console.log('\nDB TOTALS:');
  for (const [key, val] of Object.entries(counts)) {
    console.log(`  ${key}: ${val}`);
  }

  // Top societies by conferences
  const topSocieties = db.prepare(`
    SELECT s.name, COUNT(*) as cnt
    FROM conferences c JOIN societies s ON c.society_id = s.id
    GROUP BY s.id ORDER BY cnt DESC LIMIT 15
  `).all();
  console.log('\nTop 15 organizations:');
  for (const s of topSocieties) {
    console.log(`  ${s.cnt.toString().padStart(5)} | ${s.name}`);
  }

  // Top speakers
  const topSpeakers = db.prepare(`
    SELECT p.name, p.affiliation, COUNT(*) as cnt
    FROM roles r JOIN persons p ON r.person_id = p.id
    GROUP BY p.id ORDER BY cnt DESC LIMIT 15
  `).all();
  console.log('\nTop 15 speakers:');
  for (const s of topSpeakers) {
    console.log(`  ${s.cnt.toString().padStart(5)} | ${s.name} (${s.affiliation})`);
  }

  db.close();
}

main();
