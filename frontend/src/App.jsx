import { Routes, Route, Link, useNavigate, useSearchParams, useParams } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { api } from './api'
import { Search, Calendar, Users, Building2, ChevronRight, MapPin, Clock, User, Tag, BarChart3, ArrowLeft, Filter, Zap, Database, Activity, X, ExternalLink, TrendingUp, Award, Crown } from 'lucide-react'

// ==================== LAYOUT ====================
function Layout({ children }) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')

  const handleSearch = (e) => {
    e.preventDefault()
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`)
  }

  return (
    <div className="min-h-screen bg-sc-bg">
      <header className="bg-sc-panel border-b border-sc-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 border border-sc-teal bg-sc-teal/10 rounded flex items-center justify-center">
              <Activity className="w-5 h-5 text-sc-teal" />
            </div>
            <div className="hidden sm:block">
              <span className="font-bold text-sm text-sc-text-bright tracking-wider sc-glow">CONGRESS</span>
              <span className="text-xs text-sc-text-dim ml-1">ANALYSIS</span>
            </div>
          </Link>
          <form onSubmit={handleSearch} className="flex-1 max-w-2xl">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sc-text-dim" />
              <input
                type="text" value={q} onChange={e => setQ(e.target.value)}
                placeholder="검색 (쉼표로 복수 키워드: 비만, MASH)"
                className="w-full pl-10 pr-4 py-2 bg-sc-bg border border-sc-border rounded text-sm text-sc-text placeholder-sc-text-dim focus:outline-none focus:border-sc-teal focus:shadow-[0_0_8px_rgba(0,133,124,0.3)]"
              />
            </div>
          </form>
          <nav className="flex gap-0.5 shrink-0">
            {[
              { to: '/calendar', icon: Calendar, label: '일정' },
              { to: '/persons', icon: Users, label: '연자' },
              { to: '/societies', icon: Building2, label: '학회' },
            ].map(n => (
              <Link key={n.to} to={n.to} className="sc-btn px-3 py-1.5 rounded flex items-center gap-1.5">
                <n.icon className="w-3.5 h-3.5" /><span className="hidden md:inline">{n.label}</span>
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-6">{children}</main>
    </div>
  )
}

// ==================== YEAR FILTER ====================
const YEAR_RANGES = [
  { label: '1Y', value: 1 }, { label: '2Y', value: 2 }, { label: '3Y', value: 3 },
  { label: '5Y', value: 5 }, { label: '7Y', value: 7 }, { label: '10Y', value: 10 },
  { label: 'ALL', value: 0 },
]

function YearFilter({ selected, onChange }) {
  return (
    <div className="flex gap-0.5">
      {YEAR_RANGES.map(r => (
        <button key={r.value} onClick={() => onChange(r.value)}
          className={`px-2.5 py-1 text-xs rounded font-mono tracking-wider transition-all ${
            selected === r.value ? 'sc-btn-active' : 'sc-btn'
          }`}>
          {r.label}
        </button>
      ))}
    </div>
  )
}

function getYearFrom(rangeValue) {
  if (rangeValue === 0) return null
  return new Date().getFullYear() - rangeValue
}

// ==================== LOADING SPINNER ====================
function LoadingSpinner({ message = 'LOADING...', estimatedMs = 4000 }) {
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    setProgress(0)
    const start = Date.now()
    const t = setInterval(() => {
      const elapsed = Date.now() - start
      // Fast to 90%, then asymptotically approach 99%
      const p = elapsed < estimatedMs
        ? (elapsed / estimatedMs) * 90
        : 90 + (1 - Math.exp(-(elapsed - estimatedMs) / 3000)) * 9
      setProgress(Math.min(p, 99))
    }, 50)
    return () => clearInterval(t)
  }, [message, estimatedMs])
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4">
      <div className="w-48">
        <div className="h-1.5 bg-sc-border rounded-full overflow-hidden">
          <div className="h-full bg-sc-teal rounded-full transition-all duration-100"
            style={{ width: `${progress}%` }} />
        </div>
      </div>
      <div className="text-sc-text-dim font-mono text-xs tracking-widest animate-pulse">{message}</div>
    </div>
  )
}

// ==================== DASHBOARD ====================
function Dashboard() {
  const [overview, setOverview] = useState(null)
  const [upcoming, setUpcoming] = useState([])
  const [recent, setRecent] = useState([])
  const [topicStats, setTopicStats] = useState([])
  const navigate = useNavigate()

  useEffect(() => {
    api.getOverview().then(data => {
      setOverview(data)
      // Fetch enough conferences to split into upcoming vs recent
      api.getConferences({ year_from: new Date().getFullYear(), limit: 30 }).then(confs => {
        const today = new Date().toISOString().slice(0, 10)
        const up = confs.filter(c => c.start_date >= today).sort((a, b) => a.start_date.localeCompare(b.start_date))
        const rec = confs.filter(c => c.start_date < today).sort((a, b) => b.start_date.localeCompare(a.start_date))
        setUpcoming(up.slice(0, 6))
        setRecent(rec.slice(0, 6))
      })
    })
    api.getTopicStats({}).then(setTopicStats)
  }, [])

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="sc-panel rounded-lg p-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-sc-teal/5 to-transparent pointer-events-none" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 bg-sc-teal rounded-full animate-pulse" />
            <span className="text-xs text-sc-teal font-mono tracking-widest uppercase">System Online</span>
          </div>
          <h1 className="text-2xl font-bold text-sc-text-bright mb-1 sc-glow tracking-wide">
            한국 의학 학술대회 분석 시스템
          </h1>
          <p className="text-sc-text-dim text-sm mb-6">주요 학회의 좌장·연자 정보와 학술 프로그램 데이터베이스</p>
          <QuickSearch navigate={navigate} />
        </div>
      </div>

      {/* Stats */}
      {overview && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: 'SOCIETIES', value: overview.societies, icon: Building2 },
            { label: 'CONFERENCES', value: overview.conferences, icon: Calendar },
            { label: 'SESSIONS', value: overview.sessions, icon: BarChart3 },
            { label: 'SPEAKERS', value: overview.persons, icon: Users },
            { label: 'ROLES', value: overview.roles, icon: Zap },
          ].map(s => (
            <div key={s.label} className="sc-panel rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <s.icon className="w-3.5 h-3.5 text-sc-teal" />
                <span className="text-[10px] text-sc-text-dim font-mono tracking-widest">{s.label}</span>
              </div>
              <div className="text-2xl font-bold text-sc-teal sc-glow font-mono">{s.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Upcoming */}
      {upcoming.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-green-400" />
              <h2 className="text-sm font-bold text-sc-text-bright tracking-wider uppercase">Upcoming Conferences</h2>
              <span className="text-[10px] text-green-400 font-mono border border-green-400/30 rounded px-1.5 py-0.5">SCHEDULED</span>
            </div>
            <Link to="/calendar" className="sc-btn px-3 py-1 rounded flex items-center gap-1 text-xs">
              전체 보기 <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {upcoming.map(c => <ConferenceCard key={c.id} conf={c} />)}
          </div>
        </section>
      )}

      {/* Recent */}
      {recent.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-sc-teal" />
              <h2 className="text-sm font-bold text-sc-text-bright tracking-wider uppercase">Recent Conferences</h2>
              <span className="text-[10px] text-sc-text-dim font-mono border border-sc-border rounded px-1.5 py-0.5">PAST</span>
            </div>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {recent.map(c => <ConferenceCard key={c.id} conf={c} />)}
          </div>
        </section>
      )}

      {/* Topics */}
      {topicStats.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Tag className="w-4 h-4 text-sc-teal" />
            <h2 className="text-sm font-bold text-sc-text-bright tracking-wider uppercase">Topic Distribution</h2>
          </div>
          <div className="sc-panel rounded-lg p-6">
            <div className="flex flex-wrap gap-2">
              {topicStats.map(t => (
                <button key={t.category} onClick={() => navigate(`/search?q=${encodeURIComponent(t.category)}`)}
                  className="sc-tag cursor-pointer hover:border-sc-teal hover:shadow-[0_0_6px_rgba(0,133,124,0.3)] transition-all">
                  {t.category} <span className="opacity-60 ml-1">[{t.count}]</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

function QuickSearch({ navigate }) {
  const [q, setQ] = useState('')
  const handleSubmit = (e) => {
    e.preventDefault()
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`)
  }
  const quickTerms = ['MASH', '비만', '심혈관', '면역항암', 'GLP-1', '당뇨', '간암', 'SGLT2']

  return (
    <div>
      <form onSubmit={handleSubmit} className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-sc-text-dim" />
          <input type="text" value={q} onChange={e => setQ(e.target.value)}
            placeholder="연자명, 토픽, 학회명..."
            className="w-full pl-11 pr-4 py-3 rounded bg-sc-bg border border-sc-border text-sc-text placeholder-sc-text-dim focus:outline-none focus:border-sc-teal focus:shadow-[0_0_10px_rgba(0,133,124,0.3)]" />
        </div>
        <button type="submit" className="px-6 py-3 bg-sc-teal text-white rounded font-mono text-sm tracking-wider hover:bg-sc-teal-light transition-colors shadow-[0_0_10px_rgba(0,133,124,0.3)]">
          SEARCH
        </button>
      </form>
      <div className="flex flex-wrap gap-1.5">
        {quickTerms.map(t => (
          <button key={t} onClick={() => navigate(`/search?q=${encodeURIComponent(t)}`)}
            className="sc-btn px-3 py-1 rounded text-xs font-mono">
            {t}
          </button>
        ))}
      </div>
    </div>
  )
}

// ==================== CONFERENCE CARD ====================
function ConferenceCard({ conf }) {
  const formatDate = (start, end) => {
    if (!start) return ''
    const s = new Date(start)
    const opts = { month: 'short', day: 'numeric' }
    let str = s.toLocaleDateString('ko-KR', opts)
    if (end && end !== start) {
      const e = new Date(end)
      str += ` - ${e.toLocaleDateString('ko-KR', opts)}`
    }
    return str
  }

  return (
    <Link to={`/conference/${conf.id}`}
      className="sc-panel rounded-lg p-4 block transition-all hover:border-sc-teal hover:shadow-[0_0_12px_rgba(0,133,124,0.2)]">
      <div className="flex items-start justify-between mb-2">
        <span className="sc-tag text-[10px]">{conf.society_name}</span>
        <span className="text-[10px] text-sc-text-dim font-mono">{conf.year}</span>
      </div>
      <h3 className="font-semibold text-sc-text-bright text-sm mb-3 line-clamp-2">{conf.name}</h3>
      <div className="space-y-1 text-xs text-sc-text-dim font-mono">
        <div className="flex items-center gap-1.5"><Calendar className="w-3 h-3 text-sc-teal/60" />{formatDate(conf.start_date, conf.end_date)}</div>
        <div className="flex items-center gap-1.5"><MapPin className="w-3 h-3 text-sc-teal/60" />{conf.venue || conf.city || conf.region || '-'}</div>
        <div className="flex items-center gap-2">
          {conf.session_count > 0 && <span className="flex items-center gap-1"><BarChart3 className="w-3 h-3 text-sc-teal/60" />{conf.session_count}</span>}
          {conf.credit > 0 && <span className="text-sc-gold">★{conf.credit}평점</span>}
          {conf.expected_attendees > 0 && <span>{conf.expected_attendees}명</span>}
        </div>
      </div>
      {conf.keywords && (
        <div className="flex flex-wrap gap-1 mt-2">
          {conf.keywords.split(',').slice(0, 3).map((kw, i) => (
            <span key={i} className="px-1.5 py-0.5 bg-sc-teal/5 border border-sc-teal/20 text-sc-teal text-[9px] rounded font-mono">{kw.trim()}</span>
          ))}
        </div>
      )}
    </Link>
  )
}

// ==================== ROLE DETAIL MODAL ====================
function RoleDetailModal({ roleId, onClose }) {
  const [role, setRole] = useState(null)
  useEffect(() => {
    if (roleId) api.getRole(roleId).then(setRole).catch(() => {})
  }, [roleId])

  if (!roleId) return null

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="sc-panel rounded-lg p-6 max-w-lg w-full max-h-[80vh] overflow-y-auto border-sc-teal" onClick={e => e.stopPropagation()}>
        {!role ? (
          <LoadingSpinner message="LOADING..." />
        ) : (
          <>
            <div className="flex items-start justify-between mb-4">
              <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                role.role_type === 'chairperson' ? 'sc-tag sc-tag-gold' : 'sc-tag sc-tag-green'
              }`}>
                {role.role_type === 'chairperson' ? '좌장' : '연자'}
              </span>
              <button onClick={onClose} className="text-sc-text-dim hover:text-sc-text"><X className="w-4 h-4" /></button>
            </div>

            {role.presentation_title && (
              <h2 className="text-base font-bold text-sc-text-bright mb-3">{role.presentation_title}</h2>
            )}

            <div className="space-y-3 mb-4">
              <div>
                <div className="text-[10px] text-sc-text-dim font-mono tracking-widest mb-1">SPEAKER</div>
                <Link to={`/person/${role.person_id}`} onClick={onClose}
                  className="text-sm text-sc-accent hover:underline">{role.person_name}</Link>
                <div className="text-xs text-sc-text-dim font-mono">{role.affiliation} · {role.department}</div>
              </div>

              {role.presentation_topic && (
                <div>
                  <div className="text-[10px] text-sc-text-dim font-mono tracking-widest mb-1">TOPIC</div>
                  <div className="flex flex-wrap gap-1">
                    {role.presentation_topic.split(',').map((t, i) => (
                      <span key={i} className="sc-tag">{t.trim()}</span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="text-[10px] text-sc-text-dim font-mono tracking-widest mb-1">SESSION</div>
                <div className="text-sm text-sc-text">{role.session_title}</div>
                <div className="text-xs text-sc-text-dim font-mono mt-1">
                  {role.date} · {role.start_time}-{role.end_time} {role.room && `· ${role.room}`}
                </div>
              </div>

              <div>
                <div className="text-[10px] text-sc-text-dim font-mono tracking-widest mb-1">CONFERENCE</div>
                <Link to={`/conference/${role.conference_id}`} onClick={onClose}
                  className="text-sm text-sc-accent hover:underline flex items-center gap-1">
                  {role.conference_name} <ExternalLink className="w-3 h-3" />
                </Link>
                <div className="text-xs text-sc-text-dim font-mono">{role.society_name} · {role.year}</div>
                <div className="text-xs text-sc-text-dim font-mono">{role.venue}, {role.city}</div>
              </div>

              {role.co_speakers && role.co_speakers.length > 0 && (
                <div>
                  <div className="text-[10px] text-sc-text-dim font-mono tracking-widest mb-1">CO-SPEAKERS IN THIS SESSION</div>
                  <div className="space-y-1.5">
                    {role.co_speakers.map(cs => (
                      <div key={cs.role_id} className="flex items-center gap-2">
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${
                          cs.role_type === 'chairperson' ? 'sc-tag sc-tag-gold' : 'sc-tag sc-tag-green'
                        }`}>{cs.role_type === 'chairperson' ? '좌장' : '연자'}</span>
                        <Link to={`/person/${cs.person_id}`} onClick={onClose}
                          className="text-xs text-sc-accent hover:underline">{cs.name}</Link>
                        <span className="text-[10px] text-sc-text-dim">{cs.affiliation}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}


// ==================== PERSON DETAIL MODAL (inline) ====================
function PersonDetailModal({ personId, searchQuery, onClose }) {
  const [person, setPerson] = useState(null)
  const [synonyms, setSynonyms] = useState([])

  useEffect(() => {
    if (personId) {
      setPerson(null)
      api.getPerson(personId).then(setPerson).catch(() => {})
    }
  }, [personId])

  useEffect(() => {
    if (searchQuery) {
      api.getSynonyms(searchQuery).then(r => setSynonyms(r.terms || [searchQuery]))
    }
  }, [searchQuery])

  if (!personId) return null

  const matchTerms = synonyms.length > 0 ? synonyms : (searchQuery ? [searchQuery] : [])
  const isTopicMatch = (role) => {
    if (matchTerms.length === 0) return false
    const fields = [role.session_title, role.presentation_title, role.topic, role.conference_name]
      .filter(Boolean).map(f => f.toLowerCase())
    return matchTerms.some(term => fields.some(f => f.includes(term.toLowerCase())))
  }

  const matchedRoles = person ? (person.roles || []).filter(isTopicMatch) : []
  const otherRoles = person ? (person.roles || []).filter(r => !isTopicMatch(r)) : []

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="sc-panel rounded-lg p-6 max-w-2xl w-full max-h-[85vh] overflow-y-auto border-sc-teal" onClick={e => e.stopPropagation()}>
        {!person ? (
          <LoadingSpinner message="LOADING PROFILE..." />
        ) : (
          <>
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 border border-sc-teal/40 bg-sc-teal/5 rounded flex items-center justify-center shrink-0">
                  <User className="w-6 h-6 text-sc-teal" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-sc-text-bright sc-glow">{person.name}</h2>
                  {person.name_en && <div className="text-xs text-sc-text-dim font-mono">{person.name_en}</div>}
                  {person.affiliations && person.affiliations.length > 0 ? (
                    <div className="text-sm text-sc-text mt-0.5">{person.affiliations.join(' / ')}</div>
                  ) : (
                    <div className="text-sm text-sc-text mt-0.5">{person.affiliation}</div>
                  )}
                  {person.specialty && <div className="text-xs text-sc-teal/80 font-mono">{person.specialty}</div>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link to={`/person/${person.id}${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ''}`}
                  onClick={onClose}
                  className="sc-btn px-2 py-1 rounded text-[10px] font-mono flex items-center gap-1">
                  FULL <ExternalLink className="w-3 h-3" />
                </Link>
                <button onClick={onClose} className="text-sc-text-dim hover:text-sc-text"><X className="w-4 h-4" /></button>
              </div>
            </div>

            {person.homonyms && person.homonyms.length > 0 && (
              <div className="mb-4 pb-3 border-b border-sc-border">
                <div className="text-[10px] font-mono tracking-widest text-sc-text-dim mb-1.5">HOMONYMS</div>
                <div className="flex flex-wrap gap-1.5">
                  {person.homonyms.map((h, i) => (
                    <button key={i} onClick={(e) => { e.stopPropagation() }}
                      className="px-2 py-1 bg-sc-panel-light border border-sc-border rounded text-[10px] text-sc-text-dim">
                      {h.affiliations.slice(0, 2).join(', ')}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="text-[10px] font-mono tracking-widest text-sc-text-dim mb-2">
              PRESENTATIONS ({(person.roles || []).length})
              {searchQuery && matchedRoles.length > 0 && (
                <span className="text-sc-gold ml-2">★ {matchedRoles.length} matching "{searchQuery}"</span>
              )}
            </div>

            <div className="space-y-2 max-h-[50vh] overflow-y-auto">
              {matchedRoles.map((r, i) => (
                <div key={`m-${i}`} className="sc-panel rounded p-3 border-sc-gold/40 bg-sc-gold/5">
                  <div className="flex items-center justify-between mb-1">
                    <span className={r.role_type === 'chairperson' ? 'sc-tag sc-tag-gold text-[9px]' : 'sc-tag sc-tag-green text-[9px]'}>
                      {r.role_type === 'chairperson' ? '좌장' : '연자'}
                    </span>
                    <span className="text-[10px] text-sc-text-dim font-mono">{r.year} · {r.date}</span>
                  </div>
                  {r.presentation_title && <div className="text-sm font-medium text-sc-gold mb-0.5">{r.presentation_title}</div>}
                  <div className="text-xs text-sc-text-dim">{r.session_title}</div>
                  <div className="text-[10px] text-sc-text-dim font-mono mt-0.5">{r.conference_name}</div>
                </div>
              ))}
              {otherRoles.slice(0, 10).map((r, i) => (
                <div key={`o-${i}`} className="sc-panel rounded p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className={r.role_type === 'chairperson' ? 'sc-tag sc-tag-gold text-[9px]' : 'sc-tag sc-tag-green text-[9px]'}>
                      {r.role_type === 'chairperson' ? '좌장' : '연자'}
                    </span>
                    <span className="text-[10px] text-sc-text-dim font-mono">{r.year} · {r.date}</span>
                  </div>
                  {r.presentation_title && <div className="text-sm font-medium text-sc-text-bright mb-0.5">{r.presentation_title}</div>}
                  <div className="text-xs text-sc-text-dim">{r.session_title}</div>
                  <div className="text-[10px] text-sc-text-dim font-mono mt-0.5">{r.conference_name}</div>
                </div>
              ))}
              {otherRoles.length > 10 && (
                <div className="text-center text-[10px] text-sc-text-dim font-mono py-2">
                  +{otherRoles.length - 10} more presentations · <Link to={`/person/${person.id}${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ''}`}
                    onClick={onClose} className="text-sc-accent hover:underline">VIEW ALL</Link>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// ==================== PAGINATION ====================
function Pagination({ current, total, perPage, onChange }) {
  const totalPages = Math.ceil(total / perPage)
  if (totalPages <= 1) return null

  const pages = []
  const maxShow = 7
  let start = Math.max(1, current - Math.floor(maxShow / 2))
  let end = Math.min(totalPages, start + maxShow - 1)
  if (end - start + 1 < maxShow) start = Math.max(1, end - maxShow + 1)

  if (start > 1) { pages.push(1); if (start > 2) pages.push('...') }
  for (let i = start; i <= end; i++) pages.push(i)
  if (end < totalPages) { if (end < totalPages - 1) pages.push('...'); pages.push(totalPages) }

  return (
    <div className="flex items-center justify-center gap-1 mt-6">
      <button onClick={() => onChange(current - 1)} disabled={current <= 1}
        className="sc-btn px-2 py-1 rounded text-xs font-mono disabled:opacity-30 disabled:cursor-not-allowed">
        ◀ PREV
      </button>
      {pages.map((p, i) => (
        p === '...' ? (
          <span key={`dot-${i}`} className="px-1 text-sc-text-dim text-xs">···</span>
        ) : (
          <button key={p} onClick={() => onChange(p)}
            className={`px-2.5 py-1 text-xs font-mono rounded transition-all ${
              p === current ? 'sc-btn-active' : 'sc-btn'
            }`}>
            {p}
          </button>
        )
      ))}
      <button onClick={() => onChange(current + 1)} disabled={current >= totalPages}
        className="sc-btn px-2 py-1 rounded text-xs font-mono disabled:opacity-30 disabled:cursor-not-allowed">
        NEXT ▶
      </button>
      <span className="text-[10px] text-sc-text-dim font-mono ml-2">{total.toLocaleString()} results</span>
    </div>
  )
}

// ==================== SEARCH RESULTS ====================
function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const q = searchParams.get('q') || ''
  const [results, setResults] = useState({ persons: [], sessions: [], conferences: [], synonyms_used: [],
    total_persons: 0, total_sessions: 0, total_conferences: 0 })
  const [tab, setTab] = useState('all')
  const [yearRange, setYearRange] = useState(5)
  const [loading, setLoading] = useState(false)
  const [pages, setPages] = useState({ person: 1, session: 1, conference: 1 })
  const [rankings, setRankings] = useState(null)
  const [showRankings, setShowRankings] = useState(true)
  const [officialOnly, setOfficialOnly] = useState(false)
  const [selectedPersonId, setSelectedPersonId] = useState(null)

  const PER_PAGE = 20
  const yf = getYearFrom(yearRange)
  const yt = yf ? new Date().getFullYear() + 1 : null
  // Build query string for detail page links (q + year filter)
  const detailQs = (id, prefix = '/person') => {
    const parts = [`q=${encodeURIComponent(q)}`]
    if (yf) parts.push(`yf=${yf}`, `yt=${yt}`)
    return `${prefix}/${id}?${parts.join('&')}`
  }

  useEffect(() => {
    if (!q) return
    setLoading(true)
    setPages({ person: 1, session: 1, conference: 1 })
    const params = { per_page: PER_PAGE }
    const yf = getYearFrom(yearRange)
    if (yf) { params.year_from = yf; params.year_to = new Date().getFullYear() + 1; }
    if (officialOnly) params.official_only = '1';
    const rankParams = {}
    if (yf) { rankParams.year_from = yf; rankParams.year_to = new Date().getFullYear() + 1; }
    if (officialOnly) rankParams.official_only = '1';
    Promise.all([
      api.search(q, params),
      api.getTopicRankings(q, rankParams),
    ]).then(([r, rank]) => { setResults(r); setRankings(rank); setLoading(false) })
  }, [q, yearRange, officialOnly])

  const fetchPage = (category, page) => {
    const params = { per_page: PER_PAGE, page, type: category }
    const yf = getYearFrom(yearRange)
    if (yf) { params.year_from = yf; params.year_to = new Date().getFullYear() + 1; }
    if (officialOnly) params.official_only = '1';
    setLoading(true)
    api.search(q, params).then(r => {
      setResults(prev => ({
        ...prev,
        ...(category === 'person' && { persons: r.persons, total_persons: r.total_persons }),
        ...(category === 'session' && { sessions: r.sessions, total_sessions: r.total_sessions }),
        ...(category === 'conference' && { conferences: r.conferences, total_conferences: r.total_conferences }),
      }))
      setPages(prev => ({ ...prev, [category]: page }))
      setLoading(false)
    })
  }

  const totalCount = (results.total_persons || 0) + (results.total_sessions || 0) + (results.total_conferences || 0)
  const tabs = [
    { key: 'all', label: 'ALL', count: totalCount },
    { key: 'person', label: 'SPEAKERS', count: results.total_persons || 0 },
    { key: 'session', label: 'SESSIONS', count: results.total_sessions || 0 },
    { key: 'conference', label: 'EVENTS', count: results.total_conferences || 0 },
  ]

  const synonyms = results.synonyms_used || []

  const handleTabChange = (key) => {
    setTab(key)
  }

  return (
    <div>
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-3">
          <Search className="w-4 h-4 text-sc-teal" />
          <h1 className="text-sm font-bold text-sc-text-bright tracking-wider">
            SEARCH: <span className="text-sc-teal sc-glow">{q}</span>
            <span className="text-sc-text-dim font-normal ml-2">[{totalCount.toLocaleString()} results]</span>
          </h1>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-[10px] text-sc-text-dim font-mono tracking-widest">PERIOD:</span>
          <YearFilter selected={yearRange} onChange={setYearRange} />
          <span className="w-px h-5 bg-sc-border" />
          <button onClick={() => setOfficialOnly(!officialOnly)}
            title="대한*학회 주관 학술대회만 표시"
            className={`px-2.5 py-1 text-xs rounded font-mono tracking-wider transition-all ${
              officialOnly ? 'sc-btn-active' : 'sc-btn'
            }`}>
            KMA 인준학회
          </button>
        </div>
        {synonyms.length > 0 && (
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <span className="text-[10px] text-sc-text-dim font-mono tracking-widest">SYNONYMS:</span>
            {synonyms.map((s, i) => (
              <button key={i} onClick={() => navigate(`/search?q=${encodeURIComponent(s)}`)}
                className="px-2 py-0.5 bg-sc-teal/10 border border-sc-teal/30 text-sc-accent text-[10px] rounded font-mono hover:bg-sc-teal/20 transition-colors">
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Rankings Dashboard */}
      {rankings && showRankings && (rankings.top_speakers.length > 0 || rankings.top_societies.length > 0) && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-sc-teal" />
              <span className="text-xs font-bold text-sc-text-bright tracking-wider uppercase">
                TOPIC RANKINGS: <span className="text-sc-teal sc-glow">{q}</span>
              </span>
            </div>
            <button onClick={() => setShowRankings(false)} className="sc-btn px-2 py-0.5 rounded text-[10px] font-mono">
              HIDE
            </button>
          </div>

          <div className="grid lg:grid-cols-3 gap-4">
            {/* Top Speakers */}
            {rankings.top_speakers.length > 0 && (
              <div className="sc-panel rounded-lg p-4 lg:col-span-2">
                <div className="flex items-center gap-2 mb-3">
                  <Award className="w-3.5 h-3.5 text-sc-gold" />
                  <span className="text-[10px] font-mono tracking-widest text-sc-text-dim">TOP SPEAKERS</span>
                </div>
                <div className="space-y-1.5">
                  {rankings.top_speakers.map((s, i) => (
                    <div key={s.id} onClick={() => setSelectedPersonId(s.id)}
                      className="flex items-center gap-2 hover:bg-sc-teal/5 rounded px-2 py-1.5 -mx-2 transition-colors group cursor-pointer">
                      <span className={`w-6 text-right font-mono text-xs shrink-0 ${
                        i < 3 ? 'text-sc-gold font-bold' : 'text-sc-text-dim'
                      }`}>
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-sc-text-bright group-hover:text-sc-teal transition-colors truncate">{s.name}</span>
                          <span className="text-[10px] text-sc-text-dim font-mono truncate">{s.affiliation}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 text-[10px] font-mono">
                        <span className="text-sc-teal font-bold">{s.topic_count}회</span>
                        <span className="text-sc-text-dim">{s.first_year}-{s.last_year}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Top Societies + Yearly Trend */}
            <div className="space-y-4">
              {rankings.top_societies.length > 0 && (
                <div className="sc-panel rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Building2 className="w-3.5 h-3.5 text-sc-teal" />
                    <span className="text-[10px] font-mono tracking-widest text-sc-text-dim">TOP SOCIETIES</span>
                  </div>
                  <div className="space-y-1.5">
                    {rankings.top_societies.map((s, i) => (
                      <a key={s.id} href={`/search?q=${encodeURIComponent(q)}&society_id=${s.id}`} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-2 hover:bg-sc-teal/5 rounded px-1 py-0.5 -mx-1 transition-colors cursor-pointer group">
                        <span className={`w-5 text-right font-mono text-[10px] shrink-0 ${
                          i < 3 ? 'text-sc-gold font-bold' : 'text-sc-text-dim'
                        }`}>{i + 1}</span>
                        <span className="text-xs text-sc-text-bright truncate flex-1 group-hover:text-sc-teal transition-colors">{s.name}</span>
                        <span className="text-[10px] text-sc-teal font-mono shrink-0">{s.session_count}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {rankings.yearly_trend.length > 1 && (
                <div className="sc-panel rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <BarChart3 className="w-3.5 h-3.5 text-sc-teal" />
                    <span className="text-[10px] font-mono tracking-widest text-sc-text-dim">YEARLY TREND</span>
                  </div>
                  <div className="space-y-1">
                    {rankings.yearly_trend.map(y => {
                      const maxSessions = Math.max(...rankings.yearly_trend.map(t => t.session_count))
                      const pct = maxSessions > 0 ? (y.session_count / maxSessions) * 100 : 0
                      return (
                        <a key={y.year} href={`/search?q=${encodeURIComponent(q)}&year_from=${y.year}&year_to=${y.year}`} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-2 hover:bg-sc-teal/5 rounded px-1 py-0.5 -mx-1 transition-colors cursor-pointer group">
                          <span className="text-[10px] text-sc-text-dim font-mono w-8 shrink-0 group-hover:text-sc-teal transition-colors">{y.year}</span>
                          <div className="flex-1 h-3 bg-sc-bg rounded overflow-hidden">
                            <div className="h-full bg-sc-teal/40 group-hover:bg-sc-teal/60 rounded transition-all"
                              style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-[10px] text-sc-text-dim font-mono w-8 text-right shrink-0 group-hover:text-sc-teal transition-colors">{y.session_count}</span>
                        </a>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {!showRankings && rankings && (
        <button onClick={() => setShowRankings(true)}
          className="sc-btn px-3 py-1 rounded text-[10px] font-mono mb-4 flex items-center gap-1.5">
          <TrendingUp className="w-3 h-3" /> SHOW RANKINGS
        </button>
      )}

      <div className="flex gap-0.5 mb-4 border-b border-sc-border pb-px">
        {tabs.map(t => (
          <button key={t.key} onClick={() => handleTabChange(t.key)}
            className={`px-4 py-2 text-xs font-mono tracking-wider border-b-2 transition-all ${
              tab === t.key
                ? 'border-sc-teal text-sc-teal'
                : 'border-transparent text-sc-text-dim hover:text-sc-text'
            }`}>
            {t.label} [{t.count.toLocaleString()}]
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner message="SCANNING DATABASE..." estimatedMs={5000} />
      ) : (
        <div className="space-y-6">
          {(tab === 'all' || tab === 'person') && results.persons.length > 0 && (
            <section>
              {tab === 'all' && <SectionHeader icon={Users} title={`SPEAKERS / CHAIRPERSONS (${(results.total_persons || 0).toLocaleString()})`} />}
              <div className="grid md:grid-cols-2 gap-3">
                {results.persons.map(p => <PersonCard key={p.id} person={p} linkTo={detailQs(p.id)} />)}
              </div>
              {tab === 'person' && (
                <Pagination current={pages.person} total={results.total_persons || 0} perPage={PER_PAGE}
                  onChange={(p) => fetchPage('person', p)} />
              )}
            </section>
          )}
          {(tab === 'all' || tab === 'session') && results.sessions.length > 0 && (
            <section>
              {tab === 'all' && <SectionHeader icon={BarChart3} title={`SESSIONS / TOPICS (${(results.total_sessions || 0).toLocaleString()})`} />}
              <div className="space-y-3">
                {results.sessions.map(s => <SessionCard key={s.id} session={s} linkTo={detailQs(s.conference_id, '/conference')} />)}
              </div>
              {tab === 'session' && (
                <Pagination current={pages.session} total={results.total_sessions || 0} perPage={PER_PAGE}
                  onChange={(p) => fetchPage('session', p)} />
              )}
            </section>
          )}
          {(tab === 'all' || tab === 'conference') && results.conferences.length > 0 && (
            <section>
              {tab === 'all' && <SectionHeader icon={Calendar} title={`CONFERENCES (${(results.total_conferences || 0).toLocaleString()})`} />}
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                {results.conferences.map(c => <ConferenceCard key={c.id} conf={c} />)}
              </div>
              {tab === 'conference' && (
                <Pagination current={pages.conference} total={results.total_conferences || 0} perPage={PER_PAGE}
                  onChange={(p) => fetchPage('conference', p)} />
              )}
            </section>
          )}
          {totalCount === 0 && (
            <div className="text-center py-12 text-sc-text-dim font-mono">NO RESULTS FOUND</div>
          )}
        </div>
      )}
      <PersonDetailModal personId={selectedPersonId} searchQuery={q} onClose={() => setSelectedPersonId(null)} />
    </div>
  )
}

function SectionHeader({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <Icon className="w-3.5 h-3.5 text-sc-teal" />
      <span className="text-[10px] font-mono tracking-widest text-sc-text-dim">{title}</span>
    </div>
  )
}

function PersonCard({ person, linkTo: linkToProp }) {
  const linkTo = linkToProp || `/person/${person.id}`
  const affiliationText = person.all_affiliations && person.all_affiliations.length > 1
    ? person.all_affiliations.slice(0, 3).join(' / ') + (person.all_affiliations.length > 3 ? ` (+${person.all_affiliations.length - 3})` : '')
    : person.affiliation
  return (
    <a href={linkTo} target="_blank" rel="noopener noreferrer"
      className="sc-panel rounded-lg p-4 flex items-start gap-3 transition-all hover:border-sc-teal">
      <div className="w-10 h-10 border border-sc-teal/30 bg-sc-teal/5 rounded flex items-center justify-center shrink-0">
        <User className="w-5 h-5 text-sc-teal" />
      </div>
      <div className="min-w-0">
        <div className="font-semibold text-sc-text-bright text-sm">{person.name}</div>
        <div className="text-xs text-sc-text-dim font-mono">{affiliationText}</div>
        <div className="text-xs text-sc-teal/70 mt-1">{person.specialty}</div>
        {person.presentation_count > 0 && (
          <div className="text-[10px] text-sc-gold font-mono mt-1">PRESENTATIONS: {person.presentation_count}</div>
        )}
      </div>
    </a>
  )
}

function SessionCard({ session, linkTo: linkToProp }) {
  const linkTo = linkToProp || `/conference/${session.conference_id || ''}`
  return (
    <a href={linkTo} target="_blank" rel="noopener noreferrer"
      className="sc-panel rounded-lg p-4 block transition-all hover:border-sc-teal">
      <div className="flex items-start justify-between mb-2">
        <span className="sc-tag text-[10px]">{session.category}</span>
        <span className="text-[10px] text-sc-text-dim font-mono">{session.year}</span>
      </div>
      <h3 className="font-semibold text-sc-text-bright text-sm mb-1">{session.title}</h3>
      <div className="text-xs text-sc-text-dim font-mono mb-2">{session.conference_name}</div>
      {session.topic && (
        <div className="flex flex-wrap gap-1">
          {session.topic.split(',').map((t, i) => (
            <span key={i} className="px-2 py-0.5 bg-sc-panel-light border border-sc-border text-sc-text-dim text-[10px] rounded font-mono">{t.trim()}</span>
          ))}
        </div>
      )}
    </a>
  )
}

// ==================== PERSON DETAIL ====================
function PersonDetail() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const highlightQuery = searchParams.get('q') || ''
  const yearFrom = searchParams.get('yf') ? Number(searchParams.get('yf')) : null
  const yearTo = searchParams.get('yt') ? Number(searchParams.get('yt')) : null
  const [person, setPerson] = useState(null)
  const [synonyms, setSynonyms] = useState([])
  const [selectedRoleId, setSelectedRoleId] = useState(null)
  const [showAll, setShowAll] = useState(false)
  const navigate = useNavigate()

  useEffect(() => { api.getPerson(id).then(setPerson) }, [id])
  useEffect(() => {
    if (highlightQuery) {
      api.getSynonyms(highlightQuery).then(r => setSynonyms(r.terms || [highlightQuery]))
    }
  }, [highlightQuery])

  if (!person) return <LoadingSpinner message="LOADING PROFILE..." />

  // Check if a role matches the search query (using synonyms for broader matching)
  const matchTerms = synonyms.length > 0 ? synonyms : (highlightQuery ? [highlightQuery] : [])
  const isTopicMatch = (role) => {
    if (matchTerms.length === 0) return false
    const fields = [role.session_title, role.presentation_title, role.topic, role.conference_name]
      .filter(Boolean).map(f => f.toLowerCase())
    return matchTerms.some(term => fields.some(f => f.includes(term.toLowerCase())))
  }
  const isInDateRange = (role) => {
    if (!yearFrom) return true
    const y = role.year
    return (!yearFrom || y >= yearFrom) && (!yearTo || y <= yearTo)
  }

  // 3 tiers: topic match + in range (gold), topic match + out of range (neutral top), no match (bottom)
  const topicInRange = highlightQuery ? (person.roles || []).filter(r => isTopicMatch(r) && isInDateRange(r)) : []
  const topicOutRange = highlightQuery ? (person.roles || []).filter(r => isTopicMatch(r) && !isInDateRange(r)) : []
  const otherRoles = highlightQuery ? (person.roles || []).filter(r => !isTopicMatch(r)) : (person.roles || [])

  return (
    <div>
      <button onClick={() => navigate(-1)} className="sc-btn px-3 py-1 rounded flex items-center gap-1 text-xs mb-4">
        <ArrowLeft className="w-3 h-3" /> BACK
      </button>

      <div className="sc-panel rounded-lg p-6 mb-6">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 border border-sc-teal/40 bg-sc-teal/5 rounded flex items-center justify-center shrink-0">
            <User className="w-8 h-8 text-sc-teal" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-sc-text-bright sc-glow">{person.name}</h1>
            <div className="text-sm text-sc-text-dim font-mono">{person.name_en}</div>
            {person.affiliations && person.affiliations.length > 0 ? (
              <div className="text-sm text-sc-text mt-1">
                {person.affiliations.join(' / ')}
              </div>
            ) : (
              <div className="text-sm text-sc-text mt-1">{person.affiliation} · {person.department}</div>
            )}
            <div className="text-sm text-sc-teal/80 font-mono">{person.specialty}</div>
          </div>
        </div>

        {person.topics && person.topics.length > 0 && (
          <div className="mt-4 pt-4 border-t border-sc-border">
            <div className="text-[10px] font-mono tracking-widest text-sc-text-dim mb-2">EXPERTISE TAGS</div>
            <div className="flex flex-wrap gap-1.5">
              {[...new Set(person.topics.flatMap(t => t.split(',').map(s => s.trim())))].map((t, i) => (
                <span key={i} className="sc-tag">{t}</span>
              ))}
            </div>
          </div>
        )}

        {/* Homonyms: other people with same name but different institution */}
        {person.homonyms && person.homonyms.length > 0 && (
          <div className="mt-4 pt-4 border-t border-sc-border">
            <div className="text-[10px] font-mono tracking-widest text-sc-text-dim mb-2">HOMONYMS (same name, different person)</div>
            <div className="flex flex-wrap gap-2">
              {person.homonyms.map((h, i) => (
                <Link key={i} to={`/person/${h.representative_id}${highlightQuery ? `?q=${encodeURIComponent(highlightQuery)}` : ''}`}
                  className="px-3 py-1.5 bg-sc-panel-light border border-sc-border rounded text-xs text-sc-text hover:border-sc-teal transition-all">
                  <span className="text-sc-text-bright">{person.name}</span>
                  <span className="text-sc-text-dim ml-1">- {h.affiliations.slice(0, 2).join(', ')}{h.affiliations.length > 2 ? ' ...' : ''}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Role card renderer */}
      {(() => {
        const renderRole = (r, i, style) => (
          <div key={`${style}-${i}`} onClick={() => setSelectedRoleId(r.id)}
            className={`sc-panel rounded-lg p-4 block transition-all hover:border-sc-teal cursor-pointer ${
              style === 'gold' ? 'border-sc-gold/40 bg-sc-gold/5' : ''
            }`}>
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className={r.role_type === 'chairperson' ? 'sc-tag-gold sc-tag' : 'sc-tag-green sc-tag'}>
                  {r.role_type === 'chairperson' ? '좌장' : r.role_type === 'speaker' ? '연자' : r.role_type}
                </span>
                {r.role_affiliation && r.role_affiliation !== person.affiliation && (
                  <span className="text-[10px] text-sc-text-dim font-mono">{r.role_affiliation}</span>
                )}
              </div>
              <span className="text-[10px] text-sc-text-dim font-mono">{r.year} · {r.date}</span>
            </div>
            {r.presentation_title && <div className={`font-medium text-sm mb-1 ${style === 'gold' ? 'text-sc-gold' : 'text-sc-text-bright'}`}>{r.presentation_title}</div>}
            <div className="text-xs text-sc-text-dim">{r.session_title}</div>
            <div className="text-[10px] text-sc-text-dim font-mono mt-1">{r.conference_name} · {r.society_name}</div>
          </div>
        )

        const yearLabel = yearFrom ? `${yearFrom}-${yearTo}` : ''

        return <>
          {/* Tier 1: topic match + in date range (gold) */}
          {topicInRange.length > 0 && (
            <>
              <div className="flex items-center gap-2 mb-4">
                <Search className="w-4 h-4 text-sc-gold" />
                <h2 className="text-sm font-bold text-sc-text-bright tracking-wider">
                  "<span className="text-sc-gold">{highlightQuery}</span>" · {yearLabel}
                  <span className="text-sc-text-dim font-normal ml-2">[{topicInRange.length}]</span>
                </h2>
              </div>
              <div className="space-y-3 mb-8">{topicInRange.map((r, i) => renderRole(r, i, 'gold'))}</div>
            </>
          )}

          {/* Tier 2: topic match + outside date range (neutral, no highlight) */}
          {topicOutRange.length > 0 && (
            <>
              <div className="flex items-center gap-2 mb-4">
                <Search className="w-4 h-4 text-sc-text-dim" />
                <h2 className="text-sm font-bold text-sc-text-bright tracking-wider">
                  "<span className="text-sc-text">{highlightQuery}</span>" · OUTSIDE FILTER
                  <span className="text-sc-text-dim font-normal ml-2">[{topicOutRange.length}]</span>
                </h2>
              </div>
              <div className="space-y-3 mb-8">{topicOutRange.map((r, i) => renderRole(r, i, 'neutral'))}</div>
            </>
          )}

          {/* Tier 3: no topic match */}
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-4 h-4 text-sc-teal" />
            <h2 className="text-sm font-bold text-sc-text-bright tracking-wider">
              {highlightQuery ? 'OTHER ' : ''}PRESENTATION HISTORY
              <span className="text-sc-text-dim font-normal ml-2">[{otherRoles.length}]</span>
            </h2>
          </div>
          <div className="space-y-3">
            {(showAll ? otherRoles : otherRoles.slice(0, 20)).map((r, i) => renderRole(r, i, 'default'))}
            {!showAll && otherRoles.length > 20 && (
              <button onClick={() => setShowAll(true)}
                className="w-full sc-btn py-2 rounded text-xs font-mono tracking-wider">
                SHOW ALL ({otherRoles.length - 20} more)
              </button>
            )}
          </div>
        </>
      })()}
      <RoleDetailModal roleId={selectedRoleId} onClose={() => setSelectedRoleId(null)} />
    </div>
  )
}

// ==================== CONFERENCE DETAIL ====================
function ConferenceDetail() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const highlightQuery = searchParams.get('q') || ''
  const [conf, setConf] = useState(null)
  const [synonyms, setSynonyms] = useState([])
  const [selectedRoleId, setSelectedRoleId] = useState(null)
  const navigate = useNavigate()

  useEffect(() => { api.getConference(id).then(setConf) }, [id])
  useEffect(() => {
    if (highlightQuery) {
      api.getSynonyms(highlightQuery).then(r => setSynonyms(r.terms || [highlightQuery]))
    }
  }, [highlightQuery])

  if (!conf) return <LoadingSpinner message="LOADING CONFERENCE..." />

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }) : ''

  return (
    <div>
      <button onClick={() => navigate(-1)} className="sc-btn px-3 py-1 rounded flex items-center gap-1 text-xs mb-4">
        <ArrowLeft className="w-3 h-3" /> BACK
      </button>

      <div className="sc-panel rounded-lg p-6 mb-6">
        <div className="flex items-center gap-2 flex-wrap mb-2">
          <span className="sc-tag text-[10px]">{conf.society_name}</span>
          {conf.region && <span className="sc-tag text-[10px]">{conf.region}</span>}
          {conf.credit > 0 && <span className="sc-tag sc-tag-gold text-[10px]">★ {conf.credit}평점</span>}
        </div>
        <h1 className="text-xl font-bold text-sc-text-bright sc-glow mt-2 mb-3">{conf.name}</h1>
        <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3 text-sm font-mono">
          <div className="flex items-center gap-2 text-sc-text-dim">
            <Calendar className="w-4 h-4 text-sc-teal/60" />
            {formatDate(conf.start_date)} ~ {formatDate(conf.end_date)}
          </div>
          <div className="flex items-center gap-2 text-sc-text-dim">
            <MapPin className="w-4 h-4 text-sc-teal/60" />
            {conf.venue || '-'}{conf.city ? `, ${conf.city}` : ''}
          </div>
          <div className="flex items-center gap-2 text-sc-text-dim">
            <BarChart3 className="w-4 h-4 text-sc-teal/60" />
            SESSIONS: {conf.sessions?.length || 0}
          </div>
          {conf.expected_attendees > 0 && (
            <div className="flex items-center gap-2 text-sc-text-dim">
              <Users className="w-4 h-4 text-sc-teal/60" />
              참가예상: {conf.expected_attendees}명
            </div>
          )}
        </div>
        {conf.organizer && (
          <div className="text-xs text-sc-text-dim font-mono mt-2">주관: {conf.organizer}</div>
        )}
        {conf.total_hours && (
          <div className="text-xs text-sc-text-dim font-mono">교육시간: {conf.total_hours}</div>
        )}
        {conf.keywords && (
          <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-sc-border">
            <span className="text-[10px] text-sc-text-dim font-mono tracking-widest mr-1">KEYWORDS:</span>
            {conf.keywords.split(',').map((kw, i) => (
              <span key={i} className="px-2 py-0.5 bg-sc-teal/5 border border-sc-teal/20 text-sc-teal text-[10px] rounded font-mono">{kw.trim()}</span>
            ))}
          </div>
        )}
      </div>

      {(() => {
        const matchTerms = synonyms.length > 0 ? synonyms : (highlightQuery ? [highlightQuery] : [])
        const isSessionMatch = (s) => {
          if (matchTerms.length === 0) return false
          const fields = [s.title, s.topic, s.category,
            ...(s.roles || []).flatMap(r => [r.person_name, r.presentation_title])
          ].filter(Boolean).map(f => f.toLowerCase())
          return matchTerms.some(term => fields.some(f => f.includes(term.toLowerCase())))
        }
        const highlighted = highlightQuery ? (conf.sessions || []).filter(isSessionMatch) : []
        const others = highlightQuery ? (conf.sessions || []).filter(s => !isSessionMatch(s)) : (conf.sessions || [])

        const renderSession = (s, isHighlight) => (
          <div key={s.id} className={`sc-panel rounded-lg p-4 ${isHighlight ? 'border-sc-gold/40 bg-sc-gold/5' : ''}`}>
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="sc-tag text-[10px]">{s.category}</span>
                <span className="px-2 py-0.5 bg-sc-panel-light border border-sc-border text-sc-text-dim text-[10px] rounded font-mono">{s.session_type}</span>
              </div>
              <div className="text-[10px] text-sc-text-dim font-mono flex items-center gap-1">
                <Clock className="w-3 h-3" />{s.start_time}-{s.end_time} {s.room && `· ${s.room}`}
              </div>
            </div>
            <h3 className={`font-semibold text-sm mb-3 ${isHighlight ? 'text-sc-gold' : 'text-sc-text-bright'}`}>{s.title}</h3>
            {s.topic && (
              <div className="flex flex-wrap gap-1 mb-3">
                {s.topic.split(',').map((t, i) => (
                  <span key={i} className="px-2 py-0.5 bg-sc-bg border border-sc-border text-sc-text-dim text-[10px] rounded font-mono">{t.trim()}</span>
                ))}
              </div>
            )}
            {s.roles && s.roles.length > 0 && (
              <div className="border-t border-sc-border pt-3 space-y-2">
                {s.roles.map((r, i) => (
                  <div key={i} onClick={() => setSelectedRoleId(r.id)}
                    className="flex items-center gap-3 hover:bg-sc-teal/5 rounded p-1.5 -mx-1.5 transition-colors cursor-pointer">
                    <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                      r.role_type === 'chairperson' ? 'sc-tag sc-tag-gold' : 'sc-tag sc-tag-green'
                    }`}>
                      {r.role_type === 'chairperson' ? '좌장' : '연자'}
                    </span>
                    <div className="min-w-0">
                      <span className="text-sm font-medium text-sc-text-bright">{r.person_name}</span>
                      <span className="text-xs text-sc-text-dim ml-2 font-mono">{r.affiliation}</span>
                      {r.presentation_title && <div className="text-xs text-sc-text-dim truncate">{r.presentation_title}</div>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )

        return <>
          {highlighted.length > 0 && (
            <>
              <div className="flex items-center gap-2 mb-4">
                <Search className="w-4 h-4 text-sc-gold" />
                <h2 className="text-sm font-bold text-sc-text-bright tracking-wider">
                  RELATED TO "<span className="text-sc-gold">{highlightQuery}</span>"
                  <span className="text-sc-text-dim font-normal ml-2">[{highlighted.length}]</span>
                </h2>
              </div>
              <div className="space-y-4 mb-8">{highlighted.map(s => renderSession(s, true))}</div>
            </>
          )}
          <div className="flex items-center gap-2 mb-4">
            <Database className="w-4 h-4 text-sc-teal" />
            <h2 className="text-sm font-bold text-sc-text-bright tracking-wider">
              {highlighted.length > 0 ? 'OTHER ' : ''}PROGRAM
              <span className="text-sc-text-dim font-normal ml-2">[{others.length}]</span>
            </h2>
          </div>
          <div className="space-y-4">{others.map(s => renderSession(s, false))}</div>
        </>
      })()}
      <RoleDetailModal roleId={selectedRoleId} onClose={() => setSelectedRoleId(null)} />
    </div>
  )
}

// ==================== CALENDAR ====================
function CalendarPage() {
  const [conferences, setConferences] = useState([])
  const [yearRange, setYearRange] = useState(5)
  const [societies, setSocieties] = useState([])
  const [selectedSociety, setSelectedSociety] = useState('')

  useEffect(() => { api.getSocieties().then(setSocieties) }, [])

  useEffect(() => {
    const params = { limit: 100 }
    const yf = getYearFrom(yearRange)
    if (yf) { params.year_from = yf; params.year_to = new Date().getFullYear() + 1; }
    if (selectedSociety) params.society_id = selectedSociety
    api.getConferences(params).then(setConferences)
  }, [yearRange, selectedSociety])

  const grouped = {}
  for (const c of conferences) {
    const m = c.start_date ? c.start_date.substring(0, 7) : 'TBD'
    if (!grouped[m]) grouped[m] = []
    grouped[m].push(c)
  }

  const formatMonth = (m) => {
    if (m === 'TBD') return 'TBD'
    const d = new Date(m + '-01')
    return d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long' })
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Calendar className="w-4 h-4 text-sc-teal" />
        <h1 className="text-sm font-bold text-sc-text-bright tracking-wider">CONFERENCE SCHEDULE</h1>
      </div>

      <div className="flex flex-wrap items-center gap-4 mb-6">
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-sc-text-dim font-mono tracking-widest">PERIOD:</span>
          <YearFilter selected={yearRange} onChange={setYearRange} />
        </div>
        <select value={selectedSociety} onChange={e => setSelectedSociety(e.target.value)}
          className="px-3 py-1.5 text-xs font-mono bg-sc-bg border border-sc-border rounded text-sc-text focus:outline-none focus:border-sc-teal">
          <option value="">ALL SOCIETIES</option>
          {societies.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      <div className="space-y-8">
        {Object.keys(grouped).sort().map(month => (
          <div key={month}>
            <div className="flex items-center gap-2 mb-3 sticky top-14 bg-sc-bg py-2 z-10">
              <div className="w-1.5 h-1.5 bg-sc-teal rounded-full" />
              <h2 className="text-xs font-mono tracking-widest text-sc-teal">{formatMonth(month)}</h2>
              <div className="flex-1 h-px bg-sc-border" />
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {grouped[month].map(c => <ConferenceCard key={c.id} conf={c} />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ==================== PERSONS LIST ====================
function PersonsPage() {
  const [persons, setPersons] = useState([])
  const [q, setQ] = useState('')
  const [specialty, setSpecialty] = useState('')

  useEffect(() => {
    const params = { limit: 100 }
    if (q) params.q = q
    if (specialty) params.specialty = specialty
    api.getPersons(params).then(setPersons)
  }, [q, specialty])

  const specialties = [...new Set(persons.map(p => p.specialty).filter(Boolean))]

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Users className="w-4 h-4 text-sc-teal" />
        <h1 className="text-sm font-bold text-sc-text-bright tracking-wider">SPEAKERS DATABASE</h1>
      </div>
      <div className="flex gap-3 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sc-text-dim" />
          <input type="text" value={q} onChange={e => setQ(e.target.value)}
            placeholder="이름 또는 소속으로 검색..."
            className="w-full pl-10 pr-4 py-2 bg-sc-bg border border-sc-border rounded text-sm text-sc-text placeholder-sc-text-dim focus:outline-none focus:border-sc-teal font-mono" />
        </div>
        <select value={specialty} onChange={e => setSpecialty(e.target.value)}
          className="px-3 py-2 text-xs font-mono bg-sc-bg border border-sc-border rounded text-sc-text focus:outline-none focus:border-sc-teal">
          <option value="">ALL SPECIALTIES</option>
          {specialties.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
        {persons.map(p => <PersonCard key={p.id} person={p} />)}
      </div>
    </div>
  )
}

// ==================== SOCIETIES LIST ====================
function SocietiesPage() {
  const [societies, setSocieties] = useState([])
  useEffect(() => { api.getSocieties().then(setSocieties) }, [])

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Building2 className="w-4 h-4 text-sc-teal" />
        <h1 className="text-sm font-bold text-sc-text-bright tracking-wider">SOCIETIES REGISTRY</h1>
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
        {societies.map(s => (
          <div key={s.id} className="sc-panel rounded-lg p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 border border-sc-teal/30 bg-sc-teal/5 rounded flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5 text-sc-teal" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-sc-text-bright text-sm truncate">{s.name}</div>
                <div className="text-[10px] text-sc-text-dim font-mono truncate">{s.name_en}</div>
              </div>
            </div>
            <div className="flex items-center justify-between text-[10px] text-sc-text-dim font-mono">
              <span>{s.specialty}</span>
              <span>EVENTS: {s.conference_count}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ==================== APP ====================
export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/person/:id" element={<PersonDetail />} />
        <Route path="/conference/:id" element={<ConferenceDetail />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/persons" element={<PersonsPage />} />
        <Route path="/societies" element={<SocietiesPage />} />
      </Routes>
    </Layout>
  )
}
