import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDb, getDb } from './database.js';
import { expandSynonyms } from './synonyms.js';
import { romanizeKoreanName } from './korean_romanize.js';
import { initSynonymCache, expandSynonymsAPI } from './synonym_api.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(cors());
app.use(express.json());

// Serve frontend static files
const distPath = path.resolve(__dirname, '..', 'frontend', 'dist');
console.log('Serving static files from:', distPath);
app.use(express.static(distPath));

initDb();
const db = getDb();
initSynonymCache();

// ==================== HELPER: Institution clustering for person dedup ====================
// Maps hospital/school names to canonical institution root
const INSTITUTION_ALIASES = {
  // 가톨릭대 계열
  '서울성모': '가톨릭', '여의도성모': '가톨릭', '부천성모': '가톨릭',
  '은평성모': '가톨릭', '의정부성모': '가톨릭', '인천성모': '가톨릭',
  '성빈센트': '가톨릭', '대전성모': '가톨릭',
  // 연세대 계열
  '세브란스': '연세', '강남세브란스': '연세', '용인세브란스': '연세',
  // 성균관대 계열
  '삼성서울': '성균관', '삼성의료원': '성균관', '강북삼성': '성균관',
  // 울산대 계열
  '서울아산': '울산', '아산병원': '울산',
  // 서울대 계열
  '분당서울대': '서울대', '보라매': '서울대', '서울대병원': '서울대', '서울대학교병원': '서울대',
  // 고려대 계열
  '안암병원': '고려', '구로병원': '고려', '안산병원': '고려',
  // 경희대 계열
  '강동경희': '경희',
  // 한림대 계열
  '강남성심': '한림', '강동성심': '한림', '춘천성심': '한림', '동탄성심': '한림', '한강성심': '한림',
  // 인하대 계열
  '인하대병원': '인하',
  // 중앙대 계열
  '중앙대병원': '중앙',
  // 이화여대 계열
  '이대목동': '이화', '이대서울': '이화', '이대병원': '이화',
  // 영문 소속명 매핑
  'Catholic Univ': '가톨릭', 'Catholic University': '가톨릭',
  'Severance': '연세', 'Yonsei Univ': '연세', 'Yonsei University': '연세',
  'Sungkyunkwan': '성균관', 'Samsung Medical': '성균관', 'Samsung Seoul': '성균관',
  'Asan Medical': '울산', 'Univ. of Ulsan': '울산', 'University of Ulsan': '울산', 'Ulsan Univ': '울산',
  'Seoul National Univ': '서울대', 'Seoul Nat': '서울대',
  'Korea Univ': '고려', 'Korea University': '고려',
  'Kyung Hee': '경희', 'Kyunghee': '경희',
  'Hallym': '한림',
  'Inha Univ': '인하',
  'Chung-Ang': '중앙', 'Chungang': '중앙',
  'Ewha': '이화',
  'Hanyang': '한양',
  'Inje Univ': '인제', 'Inje University': '인제',
  'Chonnam': '전남', 'Jeonnam': '전남',
  'Chungnam': '충남', 'Chungnam National': '충남',
  'Kyungpook': '경북', 'Gyeongsang': '경상',
  'Pusan Nat': '부산', 'Pusan National': '부산',
  'Keimyung': '계명', 'Dongsan': '계명',
  'Ajou': '아주',
  'Inha': '인하',
  'Gachon': '가천', 'Gil Medical': '가천',
  'Konkuk': '건국',
  'Dankook': '단국',
  'Wonkwang': '원광',
  'Soonchunhyang': '순천향',
  'Chonbuk': '전북', 'Jeonbuk': '전북',
  'Jeju National': '제주',
  'Kangwon': '강원', 'Kangwon National': '강원',
};

/**
 * Normalize a person name: strip titles like 교수, 원장, 박사, Dr., Prof.
 */
function normalizeName(name) {
  if (!name) return '';
  return name.trim()
    .replace(/\s*(교수|원장|박사|선생님|선생|과장|부장|실장|팀장|전문의|전임의|임상강사)\s*/g, '')
    .replace(/\s*(Prof\.|Dr\.|MD|PhD|M\.D\.|Ph\.D\.)\s*/gi, '')
    .trim();
}

/**
 * Normalize affiliation for matching: remove spaces, strip suffixes
 */
function normalizeAffiliation(aff) {
  if (!aff) return '';
  // Remove all spaces for comparison
  return aff.replace(/\s+/g, '').toLowerCase();
}

function getInstitutionKey(affiliation) {
  if (!affiliation) return '__unknown__';
  const aff = affiliation.trim();
  if (!aff) return '__unknown__';

  // Check aliases first (case-insensitive for English names)
  const affLower = aff.toLowerCase();
  for (const [alias, canonical] of Object.entries(INSTITUTION_ALIASES)) {
    if (affLower.includes(alias.toLowerCase())) return canonical;
  }

  // Remove spaces for robust matching (좋은 가정의원 == 좋은가정의원)
  const noSpace = aff.replace(/\s+/g, '');

  // Remove ALL known suffixes/department names globally (not just end)
  let clean = noSpace
    .replace(/(대학교의과대학|의과대학|의학전문대학원|대학교|대학|의대|병원|의료원|학교|센터|클리닉|의원)/g, '')
    .replace(/(내분비대사내과|내분비내과|소화기내과|가정의학과|정형외과|성형외과|신경외과|흉부외과|비뇨의학과|재활의학과|영상의학과|응급의학과|내과|외과|피부과|산부인과|안과|이비인후과|신경과|병리과)/g, '')
    .replace(/[,·\s]/g, '');

  // Strip trailing "대" if > 2 chars
  if (clean.length > 2 && clean.endsWith('대')) clean = clean.slice(0, -1);
  if (clean.length >= 2) return clean;

  // Fallback: iterative suffix stripping from first word
  const match = noSpace.match(/^([가-힣a-zA-Z]+)/);
  if (match) {
    let root = match[1];
    let prev = '';
    while (prev !== root && root.length >= 2) {
      prev = root;
      root = root.replace(/(대학교|대학|의대|병원|의료원|학교|센터|클리닉|의원)$/, '');
      if (root.length > 2 && root.endsWith('대')) root = root.slice(0, -1);
    }
    if (root.length >= 2) return root;
  }

  return noSpace;
}

/**
 * Cluster person records by institution key using prefix matching.
 * "가천" and "가천길" merge because one is prefix of the other.
 */
function clusterPersonsByInstitution(personRecords) {
  const items = personRecords.map(p => ({
    record: p,
    key: getInstitutionKey(p.affiliation),
  }));

  // Union-find for prefix + fuzzy merging
  const parent = items.map((_, i) => i);
  const find = (i) => parent[i] === i ? i : (parent[i] = find(parent[i]));
  const union = (i, j) => { parent[find(i)] = find(j); };

  // Check if two keys are similar (prefix match, or <=1 char edit distance for short keys)
  const isSimilarKey = (a, b) => {
    if (a === b) return true;
    if (a.length >= 2 && b.startsWith(a)) return true;
    if (b.length >= 2 && a.startsWith(b)) return true;
    // 1-char difference for keys of similar length (handles typos like 잠심 vs 잠실)
    if (Math.abs(a.length - b.length) <= 1 && a.length >= 3 && b.length >= 3) {
      let diffs = 0;
      const longer = a.length >= b.length ? a : b;
      const shorter = a.length >= b.length ? b : a;
      let si = 0;
      for (let li = 0; li < longer.length && diffs <= 1; li++) {
        if (si < shorter.length && longer[li] === shorter[si]) { si++; }
        else { diffs++; if (a.length === b.length) si++; }
      }
      return diffs <= 1;
    }
    return false;
  };

  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (isSimilarKey(items[i].key, items[j].key)) {
        union(i, j);
      }
    }
  }

  const groups = new Map();
  for (let i = 0; i < items.length; i++) {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(items[i].record);
  }
  return [...groups.values()];
}

/**
 * More aggressive clustering for rankings: also merge by normalized name
 * (handles "류영상" vs "류영상 교수", typos in affiliation)
 * Also merges Korean name ↔ English romanized name when institution matches.
 */
function clusterForRankings(speakers) {
  // Step 1: Group by normalized name (exact match)
  const byName = new Map();
  for (const s of speakers) {
    const nName = normalizeName(s.name);
    if (!byName.has(nName)) byName.set(nName, []);
    byName.get(nName).push(s);
  }

  // Step 2: Merge Korean↔English name groups if same institution
  // For each Korean name, generate romanized variants and check if any English name group matches
  const nameKeys = [...byName.keys()];
  const parent = {};
  nameKeys.forEach(k => parent[k] = k);
  const find = (k) => parent[k] === k ? k : (parent[k] = find(parent[k]));
  const union = (a, b) => { parent[find(a)] = find(b); };

  for (const nameA of nameKeys) {
    // Check if this is a Korean name
    if (!/[가-힣]/.test(nameA)) continue;
    const romanVariants = romanizeKoreanName(nameA).map(v => v.toLowerCase());
    if (romanVariants.length === 0) continue;

    // Get institution key for this group
    const instKeysA = new Set(byName.get(nameA).map(s => getInstitutionKey(s.affiliation)));

    for (const nameB of nameKeys) {
      if (nameA === nameB || find(nameA) === find(nameB)) continue;
      // Check if nameB is an English name that matches a romanized variant
      if (/[가-힣]/.test(nameB)) continue;
      const nameBLower = nameB.toLowerCase().replace(/[-\s]/g, '');
      const matchesRoman = romanVariants.some(v => {
        const vClean = v.replace(/[-\s]/g, '');
        return vClean === nameBLower || nameBLower === vClean;
      });
      if (!matchesRoman) continue;

      // Check institution overlap
      const instKeysB = new Set(byName.get(nameB).map(s => getInstitutionKey(s.affiliation)));
      let instMatch = false;
      for (const k of instKeysA) {
        if (k !== '__unknown__' && instKeysB.has(k)) { instMatch = true; break; }
      }
      if (instMatch) union(nameA, nameB);
    }
  }

  // Rebuild groups after Korean↔English merge
  const mergedByName = new Map();
  for (const nameKey of nameKeys) {
    const root = find(nameKey);
    if (!mergedByName.has(root)) mergedByName.set(root, []);
    mergedByName.get(root).push(...byName.get(nameKey));
  }

  // Step 3: Within each name group, cluster by institution
  const result = [];
  for (const [name, group] of mergedByName) {
    if (group.length === 1) {
      result.push(group[0]);
      continue;
    }
    const clusters = clusterPersonsByInstitution(group);
    for (const cluster of clusters) {
      const best = cluster.reduce((a, b) => a.topic_count >= b.topic_count ? a : b);
      result.push({
        ...best,
        name: normalizeName(best.name),
        topic_count: cluster.reduce((sum, s) => sum + s.topic_count, 0),
        conference_count: cluster.reduce((sum, s) => sum + s.conference_count, 0),
        first_year: Math.min(...cluster.map(s => s.first_year)),
        last_year: Math.max(...cluster.map(s => s.last_year)),
        all_affiliations: [...new Set(cluster.map(s => s.affiliation).filter(Boolean))],
      });
    }
  }
  return result;
}

// ==================== HELPER: Synonym-expanded LIKE ====================
// Short abbreviations (≤3 chars, all alphanumeric like CMV, HBV, DM) get word-boundary
// matching to prevent "CMV" from matching "ECMV". Uses GLOB for char classes.
// GLOB is case-sensitive, so we generate both upper and lower case patterns.
function isShortAbbr(term) {
  return term.length <= 3 && /^[A-Za-z][A-Za-z0-9]*$/.test(term);
}

function buildSynonymWhere(column, synonyms) {
  const parts = synonyms.map(t => {
    if (isShortAbbr(t)) {
      // GLOB word-boundary: starts with term, or preceded by non-letter
      // Always use UPPER case (medical abbreviations are uppercase in DB)
      return `(${column} GLOB ? OR ${column} GLOB ?)`;
    }
    return `${column} LIKE ?`;
  });
  return '(' + parts.join(' OR ') + ')';
}
function synonymParams(synonyms) {
  const params = [];
  for (const t of synonyms) {
    if (isShortAbbr(t)) {
      const upper = t.toUpperCase();
      params.push(`${upper}*`, `*[^A-Za-z]${upper}*`);
    } else {
      params.push(`%${t}%`);
    }
  }
  return params;
}

// ==================== SEARCH ====================
app.get('/api/search', async (req, res) => {
  const { q, type, year_from, year_to, society_id, category, region, keywords,
          page = 1, per_page = 20, official_only } = req.query;
  // KMA official society filter: society name matches "대한*학회" or "대한*의학회"
  const officialFilter = official_only === '1'
    ? ` AND so.name GLOB '대한*학회*'`
    : '';
  if (!q) return res.json({ persons: [], sessions: [], conferences: [],
    total_persons: 0, total_sessions: 0, total_conferences: 0, synonyms_used: [] });

  // Support multiple keywords separated by comma
  const rawTerms = q.replace(/['"]/g, '').split(/[,，]/).map(t => t.trim()).filter(Boolean).slice(0, 4);
  const searchTerm = rawTerms[0]; // primary term for display

  // Expand synonyms for each keyword
  let synonyms = [];
  for (const term of rawTerms) {
    const hardcoded = expandSynonyms(term);
    synonyms.push(...hardcoded);
  }
  // Deduplicate
  synonyms = [...new Set(synonyms)];

  // Fire off API synonym expansion in background (results cached for next search)
  for (const term of rawTerms) {
    expandSynonymsAPI(term).then(apiSyns => {
      // API results will be available on next search via cache
      if (apiSyns.length > 0) {
        console.log(`[SynonymAPI] Cached ${apiSyns.length} terms for "${term}"`);
      }
    }).catch(() => {});
  }

  // Also check if we have cached API synonyms from previous searches
  try {
    for (const term of rawTerms) {
      const cached = db.prepare(
        `SELECT synonyms FROM synonym_cache WHERE query = ? AND expires_at > datetime('now')`
      ).get(term.trim().toLowerCase());
      if (cached) {
        const apiSyns = JSON.parse(cached.synonyms);
        // Only add brand/generic name matches (short, specific terms), not class-level
        apiSyns.filter(s => s.length <= 40).forEach(s => synonyms.push(s));
      }
    }
    synonyms = [...new Set(synonyms)];
  } catch { /* ignore cache errors */ }

  const sp = synonymParams(synonyms);
  const pg = Math.max(1, Number(page));
  const pp = Math.max(1, Math.min(100, Number(per_page)));
  const offset = (pg - 1) * pp;

  // Search persons: by name/affiliation + by associated session topics/keywords
  let persons = [];
  let total_persons = 0;
  if (!type || type === 'person' || type === 'all') {
    // Build a CTE that merges direct + topic matches with presentation_count
    const w1 = buildSynonymWhere('p.name', synonyms);
    const w2 = buildSynonymWhere('p.affiliation', synonyms);
    const w3 = buildSynonymWhere('p.specialty', synonyms);
    const wt1 = buildSynonymWhere('s.title', synonyms);
    const wt2 = buildSynonymWhere('s.topic', synonyms);
    const wt3 = buildSynonymWhere('c.keywords', synonyms);
    const wt4 = buildSynonymWhere('c.name', synonyms);

    // Generate romanized name variants for Korean name queries
    const romanVariants = romanizeKoreanName(searchTerm);
    let romanWhere = '';
    const romanParams = [];
    if (romanVariants.length > 0) {
      // Pick top variants (most likely romanizations)
      const topVariants = romanVariants.slice(0, 40);
      romanWhere = ' OR ' + topVariants.map(() => `p.name LIKE ?`).join(' OR ');
      romanParams.push(...topVariants.map(v => `%${v}%`));
    }

    // Direct match IDs (Korean name + romanized variants)
    const directParams = [...sp, ...sp, ...sp, ...romanParams];
    const directIds = db.prepare(
      `SELECT p.id FROM persons p WHERE (${w1} OR ${w2} OR ${w3}${romanWhere})`
    ).all(...directParams).map(r => r.id);
    const directSet = new Set(directIds);

    // Topic match with counts
    let sql2 = `
      SELECT p.id, COUNT(r.id) as topic_match_count
      FROM persons p
      JOIN roles r ON r.person_id = p.id
      JOIN sessions s ON r.session_id = s.id
      JOIN conferences c ON s.conference_id = c.id
      JOIN societies so ON c.society_id = so.id
      WHERE (${wt1} OR ${wt2} OR ${wt3} OR ${wt4})
        AND p.name NOT IN ('다강사', '.', '미정', '-')
        ${officialFilter}
    `;
    const params2 = [...sp, ...sp, ...sp, ...sp];
    if (year_from) { sql2 += ` AND c.year >= ?`; params2.push(Number(year_from)); }
    if (year_to) { sql2 += ` AND c.year <= ?`; params2.push(Number(year_to)); }
    sql2 += ` GROUP BY p.id ORDER BY topic_match_count DESC`;
    const topicRows = db.prepare(sql2).all(...params2);

    // Merge: direct first, then topic (deduplicated)
    const mergedIds = [];
    const seenIds = new Set();
    for (const id of directIds) {
      if (!seenIds.has(id)) { seenIds.add(id); mergedIds.push(id); }
    }
    for (const r of topicRows) {
      if (!seenIds.has(r.id)) { seenIds.add(r.id); mergedIds.push(r.id); }
    }

    // Cluster by (name + institution) to dedup same-person different-affiliation records
    const personStmt = db.prepare('SELECT * FROM persons WHERE id = ?');
    const countStmt = db.prepare('SELECT COUNT(*) as c FROM roles WHERE person_id = ?');
    const allPersons = mergedIds.map(id => personStmt.get(id));

    // Group by name first, then cluster within each name group
    const byName = new Map();
    for (const p of allPersons) {
      if (!byName.has(p.name)) byName.set(p.name, []);
      byName.get(p.name).push(p);
    }

    // Build deduplicated person list: one entry per (name, institution cluster)
    const dedupedPersons = [];
    for (const [name, nameGroup] of byName) {
      const clusters = clusterPersonsByInstitution(nameGroup);
      for (const cluster of clusters) {
        // Pick the record with highest role count as representative
        let bestId = cluster[0].id;
        let bestCount = 0;
        let totalCount = 0;
        for (const p of cluster) {
          const c = countStmt.get(p.id).c;
          totalCount += c;
          if (c > bestCount) { bestCount = c; bestId = p.id; }
        }
        const rep = personStmt.get(bestId);
        const clusterAffiliations = [...new Set(cluster.map(p => p.affiliation).filter(Boolean))];
        dedupedPersons.push({
          ...rep,
          presentation_count: totalCount,
          match_type: cluster.some(p => directSet.has(p.id)) ? 'direct' : 'topic',
          all_affiliations: clusterAffiliations,
          merged_ids: cluster.map(p => p.id),
        });
      }
    }

    // Sort: direct matches first, then by presentation count
    dedupedPersons.sort((a, b) => {
      if (a.match_type !== b.match_type) return a.match_type === 'direct' ? -1 : 1;
      return b.presentation_count - a.presentation_count;
    });

    total_persons = dedupedPersons.length;
    persons = dedupedPersons.slice(offset, offset + pp);
  }

  // Search sessions (by title/topic/category OR by speaker name)
  let sessions = [];
  let total_sessions = 0;
  if (!type || type === 'session' || type === 'all') {
    const w1 = buildSynonymWhere('s.title', synonyms);
    const w2 = buildSynonymWhere('s.topic', synonyms);
    const w3 = buildSynonymWhere('s.category', synonyms);

    // Also match sessions by speaker name (+ romanized variants)
    const speakerSynonyms = [searchTerm];
    const speakerRoman = romanizeKoreanName(searchTerm).slice(0, 10);
    const allSpeakerTerms = [...speakerSynonyms, ...speakerRoman];
    const wSpeaker = allSpeakerTerms.map(() => `p.name LIKE ?`).join(' OR ');
    const speakerParams = allSpeakerTerms.map(t => `%${t}%`);

    // Content match
    let contentWhere = `(${w1} OR ${w2} OR ${w3})`;
    const contentParams = [...sp, ...sp, ...sp];

    // Speaker match via roles
    const speakerWhere = `s.id IN (SELECT r.session_id FROM roles r JOIN persons p ON r.person_id = p.id WHERE ${wSpeaker})`;

    let whereClause = `(${contentWhere} OR ${speakerWhere})`;
    const params = [...contentParams, ...speakerParams];

    if (year_from) { whereClause += ` AND c.year >= ?`; params.push(Number(year_from)); }
    if (year_to) { whereClause += ` AND c.year <= ?`; params.push(Number(year_to)); }
    if (society_id) { whereClause += ` AND c.society_id = ?`; params.push(Number(society_id)); }
    if (category) { whereClause += ` AND s.category LIKE ?`; params.push(`%${category}%`); }

    total_sessions = db.prepare(`
      SELECT COUNT(*) as c FROM sessions s
      JOIN conferences c ON s.conference_id = c.id
      JOIN societies so ON c.society_id = so.id
      WHERE ${whereClause} ${officialFilter}
    `).get(...params).c;

    sessions = db.prepare(`
      SELECT s.*, c.name as conference_name, c.year, c.start_date as conf_start_date,
             c.keywords as conf_keywords, c.region as conf_region, c.credit as conf_credit,
             so.name as society_name, so.specialty as society_specialty
      FROM sessions s
      JOIN conferences c ON s.conference_id = c.id
      JOIN societies so ON c.society_id = so.id
      WHERE ${whereClause} ${officialFilter}
      ORDER BY c.year DESC, s.date DESC
      LIMIT ? OFFSET ?
    `).all(...params, pp, offset);
  }

  // Search conferences
  let conferences = [];
  let total_conferences = 0;
  if (!type || type === 'conference' || type === 'all') {
    const w1 = buildSynonymWhere('c.name', synonyms);
    const w2 = buildSynonymWhere('so.name', synonyms);
    const w3 = buildSynonymWhere('c.venue', synonyms);
    const w4 = buildSynonymWhere('c.city', synonyms);
    const w5 = buildSynonymWhere('c.keywords', synonyms);

    let whereClause = `(${w1} OR ${w2} OR ${w3} OR ${w4} OR ${w5})`;
    const params = [...sp, ...sp, ...sp, ...sp, ...sp];

    if (year_from) { whereClause += ` AND c.year >= ?`; params.push(Number(year_from)); }
    if (year_to) { whereClause += ` AND c.year <= ?`; params.push(Number(year_to)); }
    if (region) { whereClause += ` AND c.region LIKE ?`; params.push(`%${region}%`); }

    total_conferences = db.prepare(`
      SELECT COUNT(*) as c FROM conferences c
      JOIN societies so ON c.society_id = so.id
      WHERE ${whereClause} ${officialFilter}
    `).get(...params).c;

    conferences = db.prepare(`
      SELECT c.*, so.name as society_name, so.specialty as society_specialty
      FROM conferences c
      JOIN societies so ON c.society_id = so.id
      WHERE ${whereClause} ${officialFilter}
      ORDER BY c.start_date DESC
      LIMIT ? OFFSET ?
    `).all(...params, pp, offset);
  }

  // Return synonyms used (excluding original query) for UI display
  const synonyms_used = synonyms.length > 1 ? synonyms.filter(s => s.toLowerCase() !== searchTerm.toLowerCase()) : [];

  res.json({ persons, sessions, conferences,
    total_persons, total_sessions, total_conferences,
    page: pg, per_page: pp, synonyms_used });
});

// ==================== PERSONS ====================
app.get('/api/persons', (req, res) => {
  const { q, specialty, limit = 50 } = req.query;
  let sql = `SELECT p.* FROM persons p WHERE 1=1`;
  const params = [];
  if (q) { sql += ` AND (p.name LIKE ? OR p.affiliation LIKE ?)`; params.push(`%${q}%`, `%${q}%`); }
  if (specialty) { sql += ` AND p.specialty LIKE ?`; params.push(`%${specialty}%`); }
  sql += ` LIMIT ?`;
  params.push(Number(limit));
  const foundPersons = db.prepare(sql).all(...params);

  // Add role counts
  const countStmt = db.prepare('SELECT COUNT(*) as c FROM roles WHERE person_id = ?');
  const result = foundPersons.map(p => ({
    ...p,
    role_count: countStmt.get(p.id).c,
  })).sort((a, b) => b.role_count - a.role_count);

  res.json(result);
});

app.get('/api/persons/:id', (req, res) => {
  const person = db.prepare('SELECT * FROM persons WHERE id = ?').get(req.params.id);
  if (!person) return res.status(404).json({ error: 'Not found' });

  // Find all person records with the same name
  const allSameName = db.prepare('SELECT id, affiliation FROM persons WHERE name = ?')
    .all(person.name);

  // Cluster by institution - only merge within same institution cluster
  const clusters = clusterPersonsByInstitution(allSameName);
  const myCluster = clusters.find(c => c.some(p => p.id === person.id)) || [{ id: person.id, affiliation: person.affiliation }];
  const mergedIds = myCluster.map(p => p.id);

  // Also return other clusters as "homonyms" (동명이인)
  const otherClusters = clusters
    .filter(c => !c.some(p => p.id === person.id))
    .map(c => ({
      representative_id: c[0].id,
      affiliations: [...new Set(c.map(p => p.affiliation).filter(Boolean))],
      person_ids: c.map(p => p.id),
    }));

  const placeholders = mergedIds.map(() => '?').join(',');

  // Merge roles from same-institution person records only
  const roles = db.prepare(`
    SELECT r.*, s.title as session_title, s.topic, s.category, s.date, s.session_type,
           c.id as conference_id, c.name as conference_name, c.year, c.venue, c.city,
           so.name as society_name, p.affiliation as role_affiliation
    FROM roles r
    JOIN persons p ON r.person_id = p.id
    JOIN sessions s ON r.session_id = s.id
    JOIN conferences c ON s.conference_id = c.id
    JOIN societies so ON c.society_id = so.id
    WHERE r.person_id IN (${placeholders})
    ORDER BY c.year DESC, s.date DESC
  `).all(...mergedIds);

  const topics = db.prepare(`
    SELECT DISTINCT r.presentation_topic
    FROM roles r WHERE r.person_id IN (${placeholders}) AND r.presentation_topic IS NOT NULL
  `).all(...mergedIds).map(r => r.presentation_topic);

  // Collect affiliations within this cluster only
  const affiliations = [...new Set(myCluster.map(p => p.affiliation).filter(Boolean))];

  res.json({ ...person, roles, topics, affiliations, merged_ids: mergedIds, homonyms: otherClusters });
});

// ==================== ROLE DETAIL (presentation detail) ====================
app.get('/api/roles/:id', (req, res) => {
  const role = db.prepare(`
    SELECT r.*,
           p.name as person_name, p.name_en as person_name_en,
           p.affiliation, p.department, p.specialty,
           s.title as session_title, s.topic as session_topic, s.category,
           s.session_type, s.date, s.start_time, s.end_time, s.room,
           c.id as conference_id, c.name as conference_name, c.year, c.venue, c.city,
           so.name as society_name
    FROM roles r
    JOIN persons p ON r.person_id = p.id
    JOIN sessions s ON r.session_id = s.id
    JOIN conferences c ON s.conference_id = c.id
    JOIN societies so ON c.society_id = so.id
    WHERE r.id = ?
  `).get(req.params.id);
  if (!role) return res.status(404).json({ error: 'Not found' });

  // Get co-speakers in the same session
  const coSpeakers = db.prepare(`
    SELECT r.id as role_id, r.role_type, r.presentation_title, r.presentation_topic,
           p.id as person_id, p.name, p.affiliation
    FROM roles r JOIN persons p ON r.person_id = p.id
    WHERE r.session_id = ? AND r.id != ?
    ORDER BY r.role_type DESC
  `).all(role.session_id, role.id);

  res.json({ ...role, co_speakers: coSpeakers });
});

// ==================== CONFERENCES ====================
app.get('/api/conferences', (req, res) => {
  const { year, status, society_id, year_from, year_to, region, keywords, limit = 50, offset = 0 } = req.query;
  let sql = `
    SELECT c.*, so.name as society_name, so.specialty as society_specialty
    FROM conferences c
    JOIN societies so ON c.society_id = so.id
    WHERE 1=1
  `;
  const params = [];
  if (year) { sql += ` AND c.year = ?`; params.push(Number(year)); }
  if (status) { sql += ` AND c.status = ?`; params.push(status); }
  if (society_id) { sql += ` AND c.society_id = ?`; params.push(Number(society_id)); }
  if (year_from) { sql += ` AND c.year >= ?`; params.push(Number(year_from)); }
  if (year_to) { sql += ` AND c.year <= ?`; params.push(Number(year_to)); }
  if (region) { sql += ` AND c.region LIKE ?`; params.push(`%${region}%`); }
  if (keywords) { sql += ` AND c.keywords LIKE ?`; params.push(`%${keywords}%`); }
  sql += ` ORDER BY c.start_date DESC LIMIT ? OFFSET ?`;
  params.push(Number(limit), Number(offset));
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/conferences/:id', (req, res) => {
  const { session_limit = 50, session_offset = 0 } = req.query;
  const conf = db.prepare(`
    SELECT c.*, so.name as society_name, so.specialty as society_specialty
    FROM conferences c JOIN societies so ON c.society_id = so.id WHERE c.id = ?
  `).get(req.params.id);
  if (!conf) return res.status(404).json({ error: 'Not found' });

  // Get total session count first
  const totalSessions = db.prepare('SELECT COUNT(*) as c FROM sessions WHERE conference_id = ?').get(req.params.id).c;

  const sessions = db.prepare(`
    SELECT s.*,
      json_group_array(json_object(
        'id', r.id, 'person_id', r.person_id, 'role_type', r.role_type,
        'presentation_title', r.presentation_title, 'person_name', p.name,
        'affiliation', p.affiliation
      )) as roles_json
    FROM sessions s
    LEFT JOIN roles r ON r.session_id = s.id
    LEFT JOIN persons p ON r.person_id = p.id
    WHERE s.conference_id = ?
    GROUP BY s.id
    ORDER BY s.date, s.start_time
    LIMIT ? OFFSET ?
  `).all(req.params.id, Number(session_limit), Number(session_offset));

  // Parse roles JSON
  for (const s of sessions) {
    try {
      s.roles = JSON.parse(s.roles_json).filter(r => r.id !== null);
    } catch { s.roles = []; }
    delete s.roles_json;
  }

  res.json({ ...conf, sessions, total_sessions: totalSessions });
});

// ==================== SESSIONS ====================
app.get('/api/sessions', (req, res) => {
  const { topic, category, conference_id, year_from, year_to } = req.query;
  let sql = `
    SELECT s.*, c.name as conference_name, c.year, so.name as society_name
    FROM sessions s
    JOIN conferences c ON s.conference_id = c.id
    JOIN societies so ON c.society_id = so.id
    WHERE 1=1
  `;
  const params = [];
  if (topic) { sql += ` AND (s.topic LIKE ? OR s.title LIKE ?)`; params.push(`%${topic}%`, `%${topic}%`); }
  if (category) { sql += ` AND s.category LIKE ?`; params.push(`%${category}%`); }
  if (conference_id) { sql += ` AND s.conference_id = ?`; params.push(Number(conference_id)); }
  if (year_from) { sql += ` AND c.year >= ?`; params.push(Number(year_from)); }
  if (year_to) { sql += ` AND c.year <= ?`; params.push(Number(year_to)); }
  sql += ` ORDER BY c.year DESC, s.date DESC LIMIT 100`;
  res.json(db.prepare(sql).all(...params));
});

// ==================== SOCIETIES ====================
app.get('/api/societies', (req, res) => {
  res.json(db.prepare(`
    SELECT s.*, COUNT(DISTINCT c.id) as conference_count
    FROM societies s LEFT JOIN conferences c ON c.society_id = s.id
    GROUP BY s.id ORDER BY s.name
  `).all());
});

// ==================== STATS ====================
app.get('/api/stats/topics', (req, res) => {
  const { year_from, year_to, limit = 20 } = req.query;
  let sql = `
    SELECT s.category, COUNT(*) as count
    FROM sessions s
    JOIN conferences c ON s.conference_id = c.id
    WHERE s.category IS NOT NULL AND s.category != ''
  `;
  const params = [];
  if (year_from) { sql += ` AND c.year >= ?`; params.push(Number(year_from)); }
  if (year_to) { sql += ` AND c.year <= ?`; params.push(Number(year_to)); }
  sql += ` GROUP BY s.category ORDER BY count DESC LIMIT ?`;
  params.push(Number(limit));
  res.json(db.prepare(sql).all(...params));
});

// Cache overview stats (refresh every 5 minutes)
let overviewCache = null;
let overviewCacheTime = 0;
app.get('/api/stats/overview', (req, res) => {
  const now = Date.now();
  if (overviewCache && now - overviewCacheTime < 300000) {
    return res.json(overviewCache);
  }
  const yearRange = db.prepare('SELECT MIN(year) as min_year, MAX(year) as max_year FROM conferences').get();
  overviewCache = {
    societies: db.prepare('SELECT COUNT(*) as c FROM societies').get().c,
    conferences: db.prepare('SELECT COUNT(*) as c FROM conferences').get().c,
    sessions: db.prepare('SELECT COUNT(*) as c FROM sessions').get().c,
    persons: db.prepare('SELECT COUNT(*) as c FROM persons').get().c,
    roles: db.prepare('SELECT COUNT(*) as c FROM roles').get().c,
    min_year: yearRange?.min_year || 2016,
    max_year: yearRange?.max_year || 2025,
  };
  overviewCacheTime = now;
  res.json(overviewCache);
});

// Keywords frequency (from KMA keywords field)
app.get('/api/stats/keywords', (req, res) => {
  const { year_from, year_to, limit = 30 } = req.query;
  // keywords field is comma-separated, we split and count
  let sql = `SELECT keywords FROM conferences WHERE keywords IS NOT NULL AND keywords != ''`;
  const params = [];
  if (year_from) { sql += ` AND year >= ?`; params.push(Number(year_from)); }
  if (year_to) { sql += ` AND year <= ?`; params.push(Number(year_to)); }

  const rows = db.prepare(sql).all(...params);
  const kwCount = {};
  for (const row of rows) {
    for (let kw of row.keywords.split(',')) {
      kw = kw.trim();
      if (kw) kwCount[kw] = (kwCount[kw] || 0) + 1;
    }
  }
  const sorted = Object.entries(kwCount).sort((a, b) => b[1] - a[1]).slice(0, Number(limit));
  res.json(sorted.map(([keyword, count]) => ({ keyword, count })));
});

// Region stats
app.get('/api/stats/regions', (req, res) => {
  const { year_from, year_to } = req.query;
  let sql = `SELECT region, COUNT(*) as count FROM conferences WHERE region IS NOT NULL AND region != ''`;
  const params = [];
  if (year_from) { sql += ` AND year >= ?`; params.push(Number(year_from)); }
  if (year_to) { sql += ` AND year <= ?`; params.push(Number(year_to)); }
  sql += ` GROUP BY region ORDER BY count DESC`;
  res.json(db.prepare(sql).all(...params));
});

// Yearly trend
app.get('/api/stats/yearly', (req, res) => {
  res.json(db.prepare(`
    SELECT year, COUNT(*) as conference_count,
           SUM(expected_attendees) as total_attendees,
           AVG(credit) as avg_credit
    FROM conferences WHERE year IS NOT NULL
    GROUP BY year ORDER BY year
  `).all());
});

// Top speakers (most presentations) - uses pre-aggregated counts
app.get('/api/stats/top-speakers', (req, res) => {
  const { limit = 20 } = req.query;
  // Fast: count from roles table grouped by person, no multi-table JOIN
  const sql = `
    SELECT p.id, p.name, p.affiliation, p.specialty,
           COUNT(r.id) as role_count
    FROM roles r
    JOIN persons p ON r.person_id = p.id
    WHERE p.name NOT IN ('다강사', '.', '미정', 'All Panelists and Audience', '-')
    GROUP BY p.id
    ORDER BY role_count DESC
    LIMIT ?
  `;
  res.json(db.prepare(sql).all(Number(limit)));
});

// ==================== TOPIC RANKINGS ====================
app.get('/api/stats/topic-rankings', (req, res) => {
  const { q, year_from, year_to, speaker_limit = 20, society_limit = 15 } = req.query;
  if (!q) return res.json({ top_speakers: [], top_societies: [], yearly_trend: [] });

  const searchTerm = q.replace(/['"]/g, '').trim();
  const synonyms = expandSynonyms(searchTerm);
  const sp = synonymParams(synonyms);

  const wt1 = buildSynonymWhere('s.title', synonyms);
  const wt2 = buildSynonymWhere('s.topic', synonyms);
  const wt3 = buildSynonymWhere('c.keywords', synonyms);
  const wt4 = buildSynonymWhere('c.name', synonyms);
  const baseWhere = `(${wt1} OR ${wt2} OR ${wt3} OR ${wt4})`;
  const baseParams = [...sp, ...sp, ...sp, ...sp];

  let yearFilter = '';
  const yearParams = [];
  if (year_from) { yearFilter += ` AND c.year >= ?`; yearParams.push(Number(year_from)); }
  if (year_to) { yearFilter += ` AND c.year <= ?`; yearParams.push(Number(year_to)); }

  // For rankings, only count sessions where the TITLE directly contains the search term
  // session.topic is just a copy of conference keywords, so it's not useful for relevance
  // This prevents speakers at '대한비만미용학회' who present on botox from ranking high for '비만'
  const titleOnlyWhere = `(${wt1})`;
  const titleOnlyParams = [...sp];

  // Top speakers: ranked by sessions where they actually present ON the topic
  // Fetch more than needed, then cluster by institution to dedup
  const rawSpeakers = db.prepare(`
    SELECT p.id, p.name, p.affiliation, p.specialty,
           COUNT(r.id) as topic_count,
           COUNT(DISTINCT c.id) as conference_count,
           MIN(c.year) as first_year, MAX(c.year) as last_year
    FROM roles r
    JOIN persons p ON r.person_id = p.id
    JOIN sessions s ON r.session_id = s.id
    JOIN conferences c ON s.conference_id = c.id
    WHERE ${titleOnlyWhere} ${yearFilter}
      AND p.name NOT IN ('다강사', '.', '미정', '-', 'All Panelists and Audience')
    GROUP BY p.id
    ORDER BY topic_count DESC
    LIMIT ?
  `).all(...titleOnlyParams, ...yearParams, Math.max(200, Number(speaker_limit) * 5));

  // Cluster speakers by normalized name + institution (handles typos, titles, spaces)
  const dedupedSpeakers = clusterForRankings(rawSpeakers);
  dedupedSpeakers.sort((a, b) => b.topic_count - a.topic_count);
  const top_speakers = dedupedSpeakers.slice(0, Number(speaker_limit));

  // Top societies: ranked by sessions with title/topic match
  const top_societies = db.prepare(`
    SELECT so.id, so.name, so.specialty,
           COUNT(DISTINCT c.id) as conference_count,
           COUNT(s.id) as session_count
    FROM sessions s
    JOIN conferences c ON s.conference_id = c.id
    JOIN societies so ON c.society_id = so.id
    WHERE ${titleOnlyWhere} ${yearFilter}
    GROUP BY so.id
    ORDER BY session_count DESC
    LIMIT ?
  `).all(...titleOnlyParams, ...yearParams, Number(society_limit));

  // Yearly trend for this topic
  const yearly_trend = db.prepare(`
    SELECT c.year, COUNT(DISTINCT c.id) as conference_count, COUNT(s.id) as session_count
    FROM sessions s
    JOIN conferences c ON s.conference_id = c.id
    WHERE ${baseWhere} AND c.year IS NOT NULL ${yearFilter}
    GROUP BY c.year
    ORDER BY c.year
  `).all(...baseParams, ...yearParams);

  res.json({ top_speakers, top_societies, yearly_trend,
    synonyms_used: synonyms.filter(s => s.toLowerCase() !== searchTerm.toLowerCase()) });
});

// ==================== SYNONYM EXPANSION (lightweight) ====================
app.get('/api/synonyms', (req, res) => {
  const { q } = req.query;
  if (!q) return res.json({ terms: [] });
  const terms = expandSynonyms(q.trim());
  res.json({ terms });
});

// SPA fallback: serve index.html for all non-API routes
app.get('/{*path}', (req, res) => {
  res.sendFile(path.resolve(__dirname, '..', 'frontend', 'dist', 'index.html'));
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Congress Analysis API running on http://0.0.0.0:${PORT}`);
});
