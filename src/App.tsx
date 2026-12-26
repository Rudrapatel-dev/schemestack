import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Calendar, Compass, FileCheck2, FileSearch, Layers, Search, ShieldCheck } from 'lucide-react';
import { CalendarView } from './components/CalendarView.js';
import { DocumentPlanView } from './components/DocumentPlanView.js';
import { DocUploadCard } from './components/DocUploadCard.js';
import { OpportunityCard } from './components/OpportunityCard.js';
import { OpportunityDrawer } from './components/OpportunityDrawer.js';
import { ProfileBar } from './components/ProfileBar.js';
import { RadarView } from './components/RadarView.js';
import { RuleParserView } from './components/RuleParserView.js';
import { OPPORTUNITIES } from './data/opportunities.js';
import { DEMO_PERSONAS } from './data/personas.js';
import verificationJson from './data/verification.json';
import { evaluateAllOpportunities } from './engine/eligibility.js';
import {
  computeEligibleBreakdown,
  getVisibleResults,
  type MatchFilter,
  type SortMode,
} from './engine/filter.js';
import { formatInrCompact, formatUsd, summarizePortfolioValue } from './engine/value.js';
import type { DocumentId, EligibilityResult, Opportunity, OpportunityCategory, StudentProfile, VerificationSnapshot } from './types/domain.js';

type AppTab = 'match' | 'plan' | 'parser' | 'calendar' | 'radar';

const GROUP_LABELS: Record<string, string> = {
  nsp_central_main: 'NSP Central Scholarships',
  state_mahadbt: 'MahaDBT State Schemes',
  state_ka_ssp: 'Karnataka SSP Schemes',
  state_wb_svmcm: 'WB SVMCM',
  state_up_scholarship: 'UP Scholarship',
  state_ts_epass: 'Telangana TS ePASS',
  state_gujarat_dg: 'Digital Gujarat',
};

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
  const [sortBy, setSortBy] = useState<SortMode>('value');
  const [inspectedId, setInspectedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ profile, ownedDocs: Array.from(ownedDocs), savedIds: Array.from(savedIds), activePersonaId, customOpportunities }));
    } catch { /* ignore */ }
  }, [profile, ownedDocs, savedIds, activePersonaId, customOpportunities]);

  const combinedOpportunities = useMemo(() => [...customOpportunities, ...OPPORTUNITIES], [customOpportunities]);
  const allResults = useMemo(() => evaluateAllOpportunities(combinedOpportunities, profile, ownedDocs), [combinedOpportunities, profile, ownedDocs]);
  const summary = useMemo(() => summarizePortfolioValue(allResults), [allResults]);
  const eligibleBreakdown = useMemo(() => computeEligibleBreakdown(allResults), [allResults]);
  const inspectedResult = useMemo(() => allResults.find((r) => r.opportunity.id === inspectedId) ?? null, [allResults, inspectedId]);
  const verifiedCount = useMemo(() => OPPORTUNITIES.filter((o) => {
    const s = verificationSnapshot.records[o.id]?.status;
    return s === 'verified' || s === 'redirected';
  }).length, []);

  const hasExtraFilters = categoryFilter !== 'all' || searchQuery.trim() !== '';

  const { tabCounts, visibleResults } = useMemo(
    () =>
      getVisibleResults(allResults, {
        matchFilter,
        categoryFilter,
        searchQuery,
        sortBy,
        savedIds,
      }),
    [allResults, matchFilter, categoryFilter, searchQuery, sortBy, savedIds],
  );

  const handleResetFilters = () => {
    setCategoryFilter('all');
    setSearchQuery('');
  };

  const handleShowAllEligible = () => {
    setMatchFilter('eligible');
    setCategoryFilter('all');
    setSearchQuery('');
    document.getElementById('matches-toolbar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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
          <div className="topbar-meta"><span className="badge badge-slate">100% private • Local only</span></div>
        </div>
      </header>
      <main className="container">
        {tab === 'match' && (
          <>
            <div className="hero-strip">
              <div><h1>Know what you&rsquo;re leaving on the table.</h1><p>Deterministic eligibility checks across Indian government schemes, scholarships, and free engineering perks — with rule citations, document bundling, and live link verification.</p></div>
              <button type="button" className="btn btn-primary" onClick={() => setTab('plan')}><FileCheck2 size={15} />Open Document Plan</button>
            </div>
            <DocUploadCard
              profile={profile}
              ownedDocs={ownedDocs}
              onToggleDoc={handleToggleDoc}
              onAddCustom={(opp) => {
                setCustomOpportunities((p) => [opp, ...p]);
                setSavedIds((p) => new Set(p).add(opp.id));
              }}
            />
            <ProfileBar
              profile={profile}
              activePersonaId={activePersonaId}
              onChange={(next) => {
                setActivePersonaId(null);
                setProfile(next);
              }}
              onSelectPersona={(id, p, docs) => {
                setActivePersonaId(id);
                setProfile(p);
                setOwnedDocs(new Set(docs));
                // Clear stale search query so switching persona never hides matches unexpectedly
                setSearchQuery('');
              }}
            />
            <div className="kpi-grid">
              <button
                type="button"
                className="kpi-card"
                onClick={handleShowAllEligible}
                style={{ textAlign: 'left', cursor: 'pointer', font: 'inherit' }}
                title="Click to show all eligible matches without category or search filters"
              >
                <div className="kpi-label">Eligible Now <span style={{ color: 'var(--emerald)', fontSize: 11 }}>Show all &rarr;</span></div>
                <div className="kpi-value emerald">{summary.eligibleCount}</div>
                <div className="kpi-sub">
                  {eligibleBreakdown.scholarship_govt + eligibleBreakdown.scholarship_private} scholarships · {eligibleBreakdown.govt_scheme} scheme{eligibleBreakdown.govt_scheme === 1 ? '' : 's'} · {eligibleBreakdown.student_perk} perks
                </div>
              </button>
              <div className="kpi-card"><div className="kpi-label">Realistic Cash Ceiling</div><div className="kpi-value">{formatInrCompact(summary.realisticMaxCashInr)}<span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)' }}>/yr</span></div><div className="kpi-sub">Deduplicates non-stackable govt schemes</div></div>
              <div className="kpi-card"><div className="kpi-label">Free Student Dev Perks</div><div className="kpi-value accent">{formatUsd(summary.eligiblePerkUsd)}</div><div className="kpi-sub">Est. annual retail value</div></div>
              <div className="kpi-card"><div className="kpi-label">Catalog Monitored</div><div className="kpi-value">{combinedOpportunities.length}</div><div className="kpi-sub">{verifiedCount > 0 ? `${verifiedCount} links HTTP-verified` : 'Run link radar to check'}</div></div>
            </div>
            {summary.exclusiveConflicts.length > 0 && (
              <div className="callout callout-amber">
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div><strong>Non-stackable scholarships detected:</strong> You qualify for multiple awards under {summary.exclusiveConflicts.map((c, idx) => <span key={c.group}>{idx > 0 ? ', ' : ''}<strong>{GROUP_LABELS[c.group] ?? c.group}</strong> ({c.count} items — highest single pick: {c.bestTitle} at {formatInrCompact(c.bestCashInr)}/yr)</span>)}. Realistic Cash Ceiling counts only the single highest award per group.</div>
              </div>
            )}
            <div id="matches-toolbar" className="toolbar">
              <div className="seg-tabs">
                <button type="button" className={`seg-tab ${matchFilter === 'eligible' ? 'active' : ''}`} onClick={() => setMatchFilter('eligible')}>Eligible<span className="seg-count">{tabCounts.eligible}</span></button>
                <button type="button" className={`seg-tab ${matchFilter === 'almost' ? 'active' : ''}`} onClick={() => setMatchFilter('almost')}>Almost<span className="seg-count">{tabCounts.almost}</span></button>
                <button type="button" className={`seg-tab ${matchFilter === 'saved' ? 'active' : ''}`} onClick={() => setMatchFilter('saved')}>Saved<span className="seg-count">{tabCounts.saved}</span></button>
                <button type="button" className={`seg-tab ${matchFilter === 'all' ? 'active' : ''}`} onClick={() => setMatchFilter('all')}>All<span className="seg-count">{tabCounts.all}</span></button>
              </div>
              <div className="filter-controls">
                <div className="search-box"><Search size={14} /><input type="text" placeholder="Search scheme, perk, state..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} /></div>
                <select aria-label="Category filter" className="filter-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as 'all' | OpportunityCategory)}>
                  <option value="all">All categories</option><option value="scholarship_govt">Govt Scholarships ({eligibleBreakdown.scholarship_govt} eligible)</option><option value="govt_scheme">Govt Schemes ({eligibleBreakdown.govt_scheme} eligible)</option><option value="scholarship_private">Private / CSR ({eligibleBreakdown.scholarship_private} eligible)</option><option value="student_perk">Free Student Perks ({eligibleBreakdown.student_perk} eligible)</option>
                </select>
                <select aria-label="Sort by" className="filter-select" value={sortBy} onChange={(e) => setSortBy(e.target.value as SortMode)}>
                  <option value="value">Sort: Highest value</option><option value="docs">Sort: Fewest missing docs</option><option value="deadline">Sort: Soonest deadline</option>
                </select>
              </div>
            </div>
            {hasExtraFilters && (
              <div className="callout callout-indigo" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '8px 14px' }}>
                <span style={{ fontSize: 12.5 }}>
                  Showing <strong>{visibleResults.length}</strong> match{visibleResults.length === 1 ? '' : 'es'} in <strong>{matchFilter}</strong> filtered by{' '}
                  {categoryFilter !== 'all' ? <strong>{categoryFilter.replace('_', ' ')}</strong> : null}
                  {categoryFilter !== 'all' && searchQuery.trim() ? ' + ' : null}
                  {searchQuery.trim() ? <>search &ldquo;<strong>{searchQuery.trim()}</strong>&rdquo;</> : null}
                  {matchFilter === 'eligible' && visibleResults.length < summary.eligibleCount ? (
                    <> ({summary.eligibleCount - visibleResults.length} other eligible hidden)</>
                  ) : null}
                </span>
                <button type="button" className="btn btn-sm" onClick={handleResetFilters}>Clear filters</button>
              </div>
            )}
            {visibleResults.length === 0 ? (
              <div className="empty-state">
                {matchFilter === 'eligible' && summary.eligibleCount > 0 && hasExtraFilters ? (
                  <>
                    <strong>No eligible items match this category/search filter.</strong>
                    <p style={{ margin: '6px 0 12px', fontSize: 13 }}>
                      You have <strong>{summary.eligibleCount} eligible</strong> opportunities overall — clear filters to view all of them.
                    </p>
                    <button type="button" className="btn btn-sm btn-primary" onClick={handleShowAllEligible}>
                      Show all {summary.eligibleCount} eligible
                    </button>
                  </>
                ) : (
                  <>
                    <strong>No matches for this filter.</strong>
                    <div style={{ marginTop: 10 }}>
                      <button type="button" className="btn btn-sm" onClick={() => { setCategoryFilter('all'); setSearchQuery(''); setMatchFilter('all'); }}>
                        Reset filters
                      </button>
                    </div>
                  </>
                )}
              </div>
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
          <div><strong>SchemeStack</strong> — Built for Indian college &amp; engineering students. Your data stays strictly in your browser.</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <span>Always verify final deadlines &amp; rules on official portals.</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                if (!window.confirm('Clear your saved profile, document ticks, bookmarks, and custom notices from this browser?')) return;
                try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
                const first = DEMO_PERSONAS[0];
                setProfile(first.profile);
                setActivePersonaId(first.id);
                setOwnedDocs(new Set(first.ownedDocs));
                setSavedIds(new Set());
                setCustomOpportunities([]);
                setCategoryFilter('all');
                setSearchQuery('');
              }}
            >
              Reset my data
            </button>
          </div>
        </div>
      </footer>
      <OpportunityDrawer result={inspectedResult} ownedDocs={ownedDocs} verification={inspectedResult ? verificationSnapshot.records[inspectedResult.opportunity.id] : undefined} onToggleDoc={handleToggleDoc} onClose={() => setInspectedId(null)} />
    </div>
  );
}

export default App;
