/**
 * Auto synonym expansion via NLM APIs (RxNorm + MeSH)
 * - RxNorm: drug name -> brand names, generics, drug class members
 * - MeSH: disease/procedure -> entry terms (synonyms), related descriptors
 * Results are cached in SQLite to avoid repeated API calls.
 */

import { getDb } from './database.js';

// In-memory cache for current session
const memCache = new Map();
const CACHE_TTL_DAYS = 30;

// Initialize cache table
export function initSynonymCache() {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS synonym_cache (
      query TEXT PRIMARY KEY,
      synonyms TEXT NOT NULL,
      source TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      expires_at TEXT DEFAULT (datetime('now', '+30 days'))
    )
  `);
}

async function fetchJson(url, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ==================== RxNorm ====================

/**
 * Given a drug name, find RxCUI (concept ID)
 */
async function getRxCui(drugName) {
  const data = await fetchJson(
    `https://rxnav.nlm.nih.gov/REST/rxcui.json?name=${encodeURIComponent(drugName)}&search=2`
  );
  if (data?.idGroup?.rxnormId) {
    return data.idGroup.rxnormId[0];
  }
  // Try approximate match
  const approx = await fetchJson(
    `https://rxnav.nlm.nih.gov/REST/approximateTerm.json?term=${encodeURIComponent(drugName)}&maxEntries=3`
  );
  if (approx?.approximateGroup?.candidate) {
    return approx.approximateGroup.candidate[0]?.rxcui;
  }
  return null;
}

/**
 * Given RxCUI, get related terms (brand names, ingredients, etc.)
 */
async function getRxRelated(rxcui) {
  const terms = new Set();
  // Get all related concepts
  const data = await fetchJson(
    `https://rxnav.nlm.nih.gov/REST/rxcui/${rxcui}/allrelated.json`
  );
  if (data?.allRelatedGroup?.conceptGroup) {
    for (const group of data.allRelatedGroup.conceptGroup) {
      // BN=Brand Name, IN=Ingredient, PIN=Precise Ingredient, SBD=Semantic Branded Drug
      if (['BN', 'IN', 'PIN', 'SY'].includes(group.tty) && group.conceptProperties) {
        for (const prop of group.conceptProperties) {
          if (prop.name) terms.add(prop.name);
        }
      }
    }
  }
  return [...terms];
}

/**
 * Get drug class members (find other drugs in same class)
 */
async function getDrugClassMembers(drugName) {
  const terms = new Set();
  const data = await fetchJson(
    `https://rxnav.nlm.nih.gov/REST/rxclass/class/byDrugName.json?drugName=${encodeURIComponent(drugName)}&relaSource=ATC`
  );
  if (data?.rxclassDrugInfoList?.rxclassDrugInfo) {
    // Get the class info
    for (const info of data.rxclassDrugInfoList.rxclassDrugInfo.slice(0, 3)) {
      const className = info.rxclassMinConceptItem?.className;
      if (className) terms.add(className);
    }
  }
  return [...terms];
}

/**
 * Full RxNorm expansion for a drug term
 */
async function expandDrugTerm(term) {
  const results = new Set();
  const rxcui = await getRxCui(term);
  if (rxcui) {
    const related = await getRxRelated(rxcui);
    related.forEach(t => results.add(t));
    const classMembers = await getDrugClassMembers(term);
    classMembers.forEach(t => results.add(t));
  }
  return [...results];
}

// ==================== MeSH ====================

/**
 * Search MeSH descriptors for a term
 */
async function searchMeSH(term) {
  const terms = new Set();

  // Search MeSH descriptors
  const data = await fetchJson(
    `https://id.nlm.nih.gov/mesh/lookup/descriptor?label=${encodeURIComponent(term)}&match=contains&limit=5`
  );

  if (data && Array.isArray(data)) {
    for (const descriptor of data) {
      if (descriptor.label) terms.add(descriptor.label);

      // Get full descriptor details for entry terms (synonyms)
      if (descriptor.resource) {
        const uid = descriptor.resource.split('/').pop();
        const detail = await fetchJson(
          `https://id.nlm.nih.gov/mesh/lookup/details?descriptor=${uid}`
        );
        if (detail?.terms) {
          for (const t of detail.terms) {
            if (t.label) terms.add(t.label);
          }
        }
      }
    }
  }

  return [...terms];
}

/**
 * Use MeSH SPARQL-like lookup for entry terms
 */
async function getMeSHEntryTerms(term) {
  const terms = new Set();

  // Try the suggest API for quick results
  const data = await fetchJson(
    `https://id.nlm.nih.gov/mesh/suggest?q=${encodeURIComponent(term)}&limit=10`
  );

  if (data && Array.isArray(data)) {
    for (const item of data) {
      if (typeof item === 'string') terms.add(item);
      else if (item.label) terms.add(item.label);
    }
  }

  return [...terms];
}

// ==================== Main expansion function ====================

/**
 * Expand a search term using NLM APIs.
 * Returns array of additional synonyms (not including the original term).
 * Results are cached in SQLite.
 */
export async function expandSynonymsAPI(query) {
  const q = query.trim();
  if (!q || q.length < 2) return [];

  // Check memory cache first
  if (memCache.has(q.toLowerCase())) {
    return memCache.get(q.toLowerCase());
  }

  // Check SQLite cache
  try {
    const db = getDb();
    const cached = db.prepare(
      `SELECT synonyms FROM synonym_cache WHERE query = ? AND expires_at > datetime('now')`
    ).get(q.toLowerCase());

    if (cached) {
      const result = JSON.parse(cached.synonyms);
      memCache.set(q.toLowerCase(), result);
      return result;
    }
  } catch { /* ignore cache errors */ }

  // Query APIs in parallel
  const allTerms = new Set();

  try {
    const [rxTerms, meshTerms, meshEntries] = await Promise.allSettled([
      expandDrugTerm(q),
      searchMeSH(q),
      getMeSHEntryTerms(q),
    ]);

    if (rxTerms.status === 'fulfilled') rxTerms.value.forEach(t => allTerms.add(t));
    if (meshTerms.status === 'fulfilled') meshTerms.value.forEach(t => allTerms.add(t));
    if (meshEntries.status === 'fulfilled') meshEntries.value.forEach(t => allTerms.add(t));
  } catch {
    // API failure - return empty (hardcoded synonyms will still work)
  }

  // Remove the original query and very short/long terms
  allTerms.delete(q);
  const result = [...allTerms].filter(t => t.length >= 2 && t.length <= 100);

  // Cache results
  try {
    const db = getDb();
    db.prepare(
      `INSERT OR REPLACE INTO synonym_cache (query, synonyms, source) VALUES (?, ?, 'nlm_api')`
    ).run(q.toLowerCase(), JSON.stringify(result));
  } catch { /* ignore cache errors */ }

  memCache.set(q.toLowerCase(), result);
  return result;
}

/**
 * Check if a term looks like it could be a drug name (English, specific patterns)
 */
export function mightBeDrugName(term) {
  const t = term.trim().toLowerCase();
  // Drug name patterns: ends in -mab, -nib, -tide, -zumab, -gliptin, -flozin, etc.
  const drugSuffixes = /(?:mab|nib|tid[ei]|zumab|liptin|flozin|statin|pril|sartan|olol|pine|zole|mycin|cillin|cycline|vir|navir|buvir|glitazone|glutide|parib|tinib|ciclib|rafenib|ertinib|izumab|ximab|mumab|tuzumab|relin|reotide|lukast|dipine|vaptan|fenac|profen|oxacin|caine|azepam|zolam|barbit|etine|amine|idone|arone|afil|denafil|olone|asone|onide|anide)$/i;
  if (drugSuffixes.test(t)) return true;
  // Known drug-related prefixes
  if (/^(glp|sglt|dpp|jak|pd-?[l1]|her2|vegf|egfr|braf|mek|cdk|parp|alk|fgfr|kras|ntrk|ret|met|ros)/i.test(t)) return true;
  return false;
}
