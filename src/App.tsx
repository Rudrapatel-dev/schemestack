import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Calendar, Compass, FileCheck2, FileSearch, Layers, Search, ShieldCheck } from 'lucide-react';
import { CalendarView } from './components/CalendarView.js';
import { DocumentPlanView } from './components/DocumentPlanView.js';
import { OpportunityCard } from './components/OpportunityCard.js';
import { OpportunityDrawer } from './components/OpportunityDrawer.js';
import { ProfileBar } from './components/ProfileBar.js';
import { RadarView } from './components/RadarView.js';
import { RuleParserView } from './components/RuleParserView.js';
import { OPPORTUNITIES } from './data/opportunities.js';
import { DEMO_PERSONAS } from './data/personas.js';
import verificationJson from './data/verification.json';
import { evaluateAllOpportunities } from './engine/eligibility.js';
import { formatInrCompact, formatUsd, summarizePortfolioValue } from './engine/value.js';
import type { DocumentId, EligibilityResult, Opportunity, OpportunityCategory, StudentProfile, VerificationSnapshot } from './types/domain.js';

type AppTab = 'match' | 'plan' | 'parser' | 'calendar' | 'radar';
type MatchFilter = 'eligible' | 'almost' | 'all' | 'saved';

const STORAGE_KEY = 'schemestack_state_v1';
const verificationSnapshot = verificationJson as VerificationSnapshot;

interface StoredState {
  profile: StudentProfile;
  ownedDocs: DocumentId[];
  savedIds: string[];
  activePersonaId: string | null;
  customOpportunities: Opportunity[];
}

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>;
      if (parsed.profile && Array.isArray(parsed.ownedDocs) && Array.isArray(parsed.savedIds)) {
        return {
          profile: parsed.profile, ownedDocs: parsed.ownedDocs, savedIds: parsed.savedIds,
          activePersonaId: parsed.activePersonaId ?? null,
          customOpportunities: Array.isArray(parsed.customOpportunities) ? parsed.customOpportunities : [],
        };
      }
    }
  } catch { /* ignore */ }
  const first = DEMO_PERSONAS[0];
  return { profile: first.profile, ownedDocs: first.ownedDocs, savedIds: ['aicte-pragati', 'github-student-pack'], activePersonaId: first.id, customOpportunities: [] };
}

export function App() {
  const [initial] = useState<StoredState>(loadInitialState);
  const [tab, setTab] = useState<AppTab>('match');
  const [profile, setProfile] = useState<StudentProfile>(initial.profile);
  const [activePersonaId, setActivePersonaId] = useState<string | null>(initial.activePersonaId);
  const [ownedDocs, setOwnedDocs] = useState<Set<DocumentId>>(() => new Set(initial.ownedDocs));
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set(initial.savedIds));
  const [customOpportunities, setCustomOpportunities] = useState<Opportunity[]>(initial.customOpportunities);
  const [matchFilter, setMatchFilter] = useState<MatchFilter>('eligible');
  const [categoryFilter, setCategoryFilter] = useState<'all' | OpportunityCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'value' | 'deadline' | 'docs'>('value');
  const [inspectedId, setInspectedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ profile, ownedDocs: Array.from(ownedDocs), savedIds: Array.from(savedIds), activePersonaId, customOpportunities }));
    } catch { /* ignore */ }
  }, [profile, ownedDocs, savedIds, activePersonaId, customOpportunities]);

  const combinedOpportunities = useMemo(() => [...customOpportunities, ...OPPORTUNITIES], [customOpportunities]);
  const allResults = useMemo(() => evaluateAllOpportunities(combinedOpportunities, profile, ownedDocs), [combinedOpportunities, profile, ownedDocs]);
  const summary = useMemo(() => summarizePortfolioValue(allResults), [allResults]);
  const inspectedResult = useMemo(() => allResults.find((r) => r.opportunity.id === inspectedId) ?? null, [allResults, inspectedId]);
  const verifiedCount = useMemo(() => OPPORTUNITIES.filter((o) => {
    const s = verificationSnapshot.records[o.id]?.status;
    return s === 'verified' || s === 'redirected';
  }).length, []);

  const visibleResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = allResults.filter((r) => {
      if (matchFilter === 'eligible' && r.status !== 'eligible') return false;
      if (matchFilter === 'almost' && r.status !== 'almost') return false;
      if (matchFilter === 'saved' && !savedIds.has(r.opportunity.id)) return false;
      if (categoryFilter !== 'all' && r.opportunity.category !== categoryFilter) return false;
      if (q) {
        const hay = [r.opportunity.title, r.opportunity.provider, r.opportunity.regionTag, r.opportunity.summary, ...r.opportunity.tags].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === 'docs') return a.missingDocuments.length - b.missingDocuments.length || b.comparableAnnualInr - a.comparableAnnualInr;
      if (sortBy === 'deadline') return (a.opportunity.deadline.nextDate ?? '9999-12-31').localeCompare(b.opportunity.deadline.nextDate ?? '9999-12-31');
      return b.comparableAnnualInr - a.comparableAnnualInr;
    });
  }, [allResults, matchFilter, categoryFilter, searchQuery, sortBy, savedIds]);

  const handleToggleDoc = (docId: DocumentId) => setOwnedDocs((prev) => { const n = new Set(prev); if (n.has(docId)) n.delete(docId); else n.add(docId); return n; });
  const handleToggleSave = (id: string) => setSavedIds((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const handleInspect = (r: EligibilityResult) => setInspectedId(r.opportunity.id);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark"><Layers size={18} /></div>
            <div><div className="brand-name">SchemeStack</div><div className="brand-sub">India Student Eligibility Engine</div></div>
          </div>
          <nav className="nav-tabs" aria-label="Primary navigation">
            <button type="button" className={`nav-tab ${tab === 'match' ? 'active' : ''}`} onClick={() => setTab('match')}><Compass size={15} />Match<span className="nav-pill">{summary.eligibleCount}</span></button>
            <button type="button" className={`nav-tab ${tab === 'plan' ? 'active' : ''}`} onClick={() => setTab('plan')}><FileCheck2 size={15} />Document Plan</button>
            <button type="button" className={`nav-tab ${tab === 'parser' ? 'active' : ''}`} onClick={() => setTab('parser')}><FileSearch size={15} />Rule Check</button>
            <button type="button" className={`nav-tab ${tab === 'calendar' ? 'active' : ''}`} onClick={() => setTab('calendar')}><Calendar size={15} />Calendar</button>
            <button type="button" className={`nav-tab ${tab === 'radar' ? 'active' : ''}`} onClick={() => setTab('radar')}><ShieldCheck size={15} />Link Radar{verifiedCount > 0 && <span className="nav-pill">{verifiedCount}</span>}</button>
          </nav>
          <div className="topbar-meta"><span className="badge badge-slate">No login • Zero API key</span></div>
        </div>
      </header>
      <main className="container">
        {tab === 'match' && (
          <>
            <div className="hero-strip">
              <div><h1>Know what you&rsquo;re leaving on the table.</h1><p>Deterministic eligibility checks across Indian government schemes, scholarships, and free engineering perks — with rule citations, document bundling, and live link verification.</p></div>
              <button type="button" className="btn btn-primary" onClick={() => setTab('plan')}><FileCheck2 size={15} />Open Document Plan</button>
            </div>
            <ProfileBar profile={profile} activePersonaId={activePersonaId} onChange={(next) => { setActivePersonaId(null); setProfile(next); }} onSelectPersona={(id, p, docs) => { setActivePersonaId(id); setProfile(p); setOwnedDocs(new Set(docs)); }} />
            <div className="kpi-grid">
              <div className="kpi-card"><div className="kpi-label">Eligible Now</div><div className="kpi-value emerald">{summary.eligibleCount}</div><div className="kpi-sub">+ {summary.almostCount} almost eligible</div></div>
              <div className="kpi-card"><div className="kpi-label">Realistic Cash Ceiling</div><div className="kpi-value">{formatInrCompact(summary.realisticMaxCashInr)}<span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)' }}>/yr</span></div><div className="kpi-sub">Deduplicates non-stackable govt schemes</div></div>
              <div className="kpi-card"><div className="kpi-label">Free Student Dev Perks</div><div className="kpi-value accent">{formatUsd(summary.eligiblePerkUsd)}</div><div className="kpi-sub">Est. annual retail value</div></div>
              <div className="kpi-card"><div className="kpi-label">Catalog Monitored</div><div className="kpi-value">{combinedOpportunities.length}</div><div className="kpi-sub">{verifiedCount > 0 ? `${verifiedCount} links HTTP-verified` : 'Run link radar to check'}</div></div>
            </div>
            {summary.exclusiveConflicts.length > 0 && (
              <div className="callout callout-amber">
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div><strong>Smart non-stacking check:</strong> You match multiple scholarships inside {summary.exclusiveConflicts.map((c) => <span key={c.group}><strong>{c.group}</strong> ({c.count} items — highest: {c.bestTitle} at {formatInrCompact(c.bestCashInr)}/yr)</span>)}. Our Realistic Cash Ceiling counts only the single highest award per group.</div>
              </div>
            )}
            <div className="toolbar">
              <div className="seg-tabs">
                <button type="button" className={`seg-tab ${matchFilter === 'eligible' ? 'active' : ''}`} onClick={() => setMatchFilter('eligible')}>Eligible<span className="seg-count">{summary.eligibleCount}</span></button>
                <button type="button" className={`seg-tab ${matchFilter === 'almost' ? 'active' : ''}`} onClick={() => setMatchFilter('almost')}>Almost<span className="seg-count">{summary.almostCount}</span></button>
                <button type="button" className={`seg-tab ${matchFilter === 'saved' ? 'active' : ''}`} onClick={() => setMatchFilter('saved')}>Saved<span className="seg-count">{savedIds.size}</span></button>
                <button type="button" className={`seg-tab ${matchFilter === 'all' ? 'active' : ''}`} onClick={() => setMatchFilter('all')}>All<span className="seg-count">{combinedOpportunities.length}</span></button>
              </div>
              <div className="filter-controls">
                <div className="search-box"><Search size={14} /><input type="text" placeholder="Search scheme, perk, state..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} /></div>
                <select aria-label="Category filter" className="filter-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as 'all' | OpportunityCategory)}>
                  <option value="all">All categories</option><option value="scholarship_govt">Govt Scholarships</option><option value="govt_scheme">Govt Schemes</option><option value="scholarship_private">Private / CSR</option><option value="student_perk">Free Student Perks</option>
                </select>
                <select aria-label="Sort by" className="filter-select" value={sortBy} onChange={(e) => setSortBy(e.target.value as 'value' | 'deadline' | 'docs')}>
                  <option value="value">Sort: Highest value</option><option value="docs">Sort: Fewest missing docs</option><option value="deadline">Sort: Soonest deadline</option>
                </select>
              </div>
            </div>
            {visibleResults.length === 0 ? (
              <div className="empty-state"><strong>No matches for this filter.</strong><div style={{ marginTop: 10 }}><button type="button" className="btn btn-sm" onClick={() => { setCategoryFilter('all'); setSearchQuery(''); setMatchFilter('all'); }}>Reset filters</button></div></div>
            ) : (
              <div className="cards-grid">{visibleResults.map((res) => <OpportunityCard key={res.opportunity.id} result={res} verification={verificationSnapshot.records[res.opportunity.id]} isSaved={savedIds.has(res.opportunity.id)} onToggleSave={handleToggleSave} onInspect={handleInspect} />)}</div>
            )}
          </>
        )}
        {tab === 'plan' && <DocumentPlanView results={allResults} ownedDocs={ownedDocs} onToggleDoc={handleToggleDoc} onInspectById={(id) => setInspectedId(id)} />}
        {tab === 'parser' && (
          <RuleParserView
            profile={profile} ownedDocs={ownedDocs} customOpportunities={customOpportunities}
            onAddCustom={(opp) => { setCustomOpportunities((p) => [opp, ...p]); setSavedIds((p) => new Set(p).add(opp.id)); }}
            onRemoveCustom={(id) => { setCustomOpportunities((p) => p.filter((o) => o.id !== id)); setSavedIds((p) => { const n = new Set(p); n.delete(id); return n; }); }}
          />
        )}
        {tab === 'calendar' && <CalendarView results={allResults} savedIds={savedIds} onInspect={handleInspect} />}
        {tab === 'radar' && <RadarView opportunities={OPPORTUNITIES} snapshot={verificationSnapshot} />}
      </main>
      <footer className="footer">
        <div className="footer-inner">
          <div><strong>SchemeStack</strong> — Built for SyntaxHacks 2026. Client-side deterministic eligibility engine.</div>
          <div>Confirm final scholarship rules &amp; deadlines on the linked official portal.</div>
        </div>
      </footer>
      <OpportunityDrawer result={inspectedResult} ownedDocs={ownedDocs} verification={inspectedResult ? verificationSnapshot.records[inspectedResult.opportunity.id] : undefined} onToggleDoc={handleToggleDoc} onClose={() => setInspectedId(null)} />
    </div>
  );
}

export default App;
