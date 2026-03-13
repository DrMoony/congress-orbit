const BASE = '/api';

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export const api = {
  search: (q, params = {}) => {
    const sp = new URLSearchParams({ q, ...params });
    return fetchJson(`${BASE}/search?${sp}`);
  },
  getSynonyms: (q) => fetchJson(`${BASE}/synonyms?q=${encodeURIComponent(q)}`),
  getPersons: (params = {}) => {
    const sp = new URLSearchParams(params);
    return fetchJson(`${BASE}/persons?${sp}`);
  },
  getPerson: (id) => fetchJson(`${BASE}/persons/${id}`),
  getConferences: (params = {}) => {
    const sp = new URLSearchParams(params);
    return fetchJson(`${BASE}/conferences?${sp}`);
  },
  getConference: (id) => fetchJson(`${BASE}/conferences/${id}`),
  getSocieties: () => fetchJson(`${BASE}/societies`),
  getTopicStats: (params = {}) => {
    const sp = new URLSearchParams(params);
    return fetchJson(`${BASE}/stats/topics?${sp}`);
  },
  getOverview: () => fetchJson(`${BASE}/stats/overview`),
  getRole: (id) => fetchJson(`${BASE}/roles/${id}`),
  getKeywordStats: (params = {}) => {
    const sp = new URLSearchParams(params);
    return fetchJson(`${BASE}/stats/keywords?${sp}`);
  },
  getRegionStats: (params = {}) => {
    const sp = new URLSearchParams(params);
    return fetchJson(`${BASE}/stats/regions?${sp}`);
  },
  getYearlyStats: () => fetchJson(`${BASE}/stats/yearly`),
  getTopSpeakers: (params = {}) => {
    const sp = new URLSearchParams(params);
    return fetchJson(`${BASE}/stats/top-speakers?${sp}`);
  },
  getTopicRankings: (q, params = {}) => {
    const sp = new URLSearchParams({ q, ...params });
    return fetchJson(`${BASE}/stats/topic-rankings?${sp}`);
  },
};
