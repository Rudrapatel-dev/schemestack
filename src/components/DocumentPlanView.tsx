import { useMemo, useState } from 'react';
import { Check, CheckCircle2, Clock, Sparkles, TrendingUp } from 'lucide-react';
import { DOCUMENTS_CATALOG, DOCUMENT_LIST } from '../data/documents.js';
import { buildDocumentPlan } from '../engine/optimizer.js';
import { formatInrCompact, formatUsd } from '../engine/value.js';
import type { DocumentId, EligibilityResult } from '../types/domain.js';

interface DocumentPlanViewProps {
  results: EligibilityResult[];
  ownedDocs: Set<DocumentId>;
  onToggleDoc: (docId: DocumentId) => void;
  onInspectById: (id: string) => void;
}

export function DocumentPlanView({ results, ownedDocs, onToggleDoc, onInspectById }: DocumentPlanViewProps) {
  const [includeAlmost, setIncludeAlmost] = useState(false);
  const plan = useMemo(() => buildDocumentPlan(results, ownedDocs, DOCUMENTS_CATALOG, { includeAlmost }), [results, ownedDocs, includeAlmost]);
  const oppMap = useMemo(() => {
    const map = new Map<string, EligibilityResult>();
    for (const r of results) map.set(r.opportunity.id, r);
    return map;
  }, [results]);

  const curvePoints = useMemo(() => {
    const pts = [{ label: 'Now', value: plan.alreadyUnlockedValueInr, unlocked: plan.alreadyUnlockedIds.length }];
    for (const step of plan.steps.slice(0, 8)) pts.push({ label: `+${step.document.shortName}`, value: step.cumulativeValueInr, unlocked: step.cumulativeUnlockedCount });
    return pts;
  }, [plan]);

  const maxVal = Math.max(1, plan.totalTargetValueInr, ...curvePoints.map((p) => p.value));
  const chartW = 640, chartH = 190, padX = 48, padTop = 20, padBottom = 36;
  const innerW = chartW - padX * 2, innerH = chartH - padTop - padBottom;
  const polyline = curvePoints.map((p, i) => `${curvePoints.length === 1 ? padX + innerW / 2 : padX + (i / (curvePoints.length - 1)) * innerW},${padTop + innerH - (p.value / maxVal) * innerH}`).join(' ');
  const areaPath = curvePoints.length > 1 ? `M ${padX},${padTop + innerH} L ${polyline} L ${padX + innerW},${padTop + innerH} Z` : '';

  return (
    <div>
      <div className="hero-strip">
        <div>
          <h1>Document Unlock Optimizer</h1>
          <p>Tick the documents you already have. Our greedy weighted set-cover engine ranks the exact next documents to unlock maximum ₹ scholarships &amp; free dev perks with least paperwork.</p>
        </div>
        <label className={`check-pill ${includeAlmost ? 'checked' : ''}`} style={{ height: 36 }}>
          <input type="checkbox" checked={includeAlmost} onChange={(e) => setIncludeAlmost(e.target.checked)} />Include &ldquo;Almost Eligible&rdquo; items
        </label>
      </div>
      <div className="kpi-grid">
        <div className="kpi-card"><div className="kpi-label">Already Claimable Today</div><div className="kpi-value emerald">{plan.alreadyUnlockedIds.length} / {plan.totalTargetCount}</div><div className="kpi-sub">{formatInrCompact(plan.alreadyUnlockedValueInr)} est. combined annual value</div></div>
        <div className="kpi-card"><div className="kpi-label">Docs Remaining for 100%</div><div className="kpi-value accent">{plan.steps.length}</div><div className="kpi-sub">Ranked by marginal value ÷ effort</div></div>
        <div className="kpi-card"><div className="kpi-label">Total Target Value</div><div className="kpi-value">{formatInrCompact(plan.totalTargetValueInr)}</div><div className="kpi-sub">Cash grants + est. perk value (₹85/USD ref)</div></div>
        <div className="kpi-card"><div className="kpi-label">Ready Cash Unlocked Now</div><div className="kpi-value emerald">{formatInrCompact(plan.alreadyUnlockedCashInr)}</div><div className="kpi-sub">+ {formatUsd(plan.alreadyUnlockedPerkUsd)} in student software perks</div></div>
      </div>
      <div className="panel chart-panel">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><TrendingUp size={16} color="var(--accent)" /><strong style={{ fontFamily: 'var(--font-display)', fontSize: 15 }}>Cumulative Value Unlock Curve</strong></div>
          <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Each step adds the highest-ROI missing document</span>
        </div>
        <svg viewBox={`0 0 ${chartW} ${chartH}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="Cumulative scholarship and perk value unlocked">
          {[0, 0.5, 1].map((t) => {
            const y = padTop + innerH - t * innerH;
            return <g key={t}><line x1={padX} x2={padX + innerW} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray={t === 0 ? undefined : '4 4'} /><text x={padX - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748b" fontFamily="var(--font-mono)">{formatInrCompact(maxVal * t)}</text></g>;
          })}
          {areaPath && <path d={areaPath} fill="rgba(49,46,129,0.08)" />}
          {curvePoints.length > 1 && <polyline points={polyline} fill="none" stroke="#312e81" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
          {curvePoints.map((p, i) => {
            const x = curvePoints.length === 1 ? padX + innerW / 2 : padX + (i / (curvePoints.length - 1)) * innerW;
            const y = padTop + innerH - (p.value / maxVal) * innerH;
            return <g key={i}><circle cx={x} cy={y} r="4.5" fill={i === 0 ? '#047857' : '#312e81'} stroke="#fff" strokeWidth="2" /><text x={x} y={padTop + innerH + 16} textAnchor="middle" fontSize="9.5" fill="#475569">{p.label.length > 14 ? p.label.slice(0, 13) + '…' : p.label}</text><text x={x} y={y - 9} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0f172a">{p.unlocked}✓</text></g>;
          })}
        </svg>
      </div>
      <div className="plan-layout">
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 16, margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 7 }}><Sparkles size={16} color="var(--accent)" />Recommended Next Documents</h2>
          {plan.steps.length === 0 ? (
            <div className="empty-state"><CheckCircle2 size={32} color="var(--emerald)" style={{ marginBottom: 8 }} /><div style={{ fontWeight: 700, color: 'var(--ink)', fontSize: 15 }}>You hold every document for your eligible list!</div></div>
          ) : plan.steps.map((step) => (
            <div key={step.documentId} className="step-card">
              <div className="step-num">{step.step}</div>
              <div className="step-body">
                <div className="step-top">
                  <div>
                    <h3 className="step-title">{step.document.name}</h3>
                    <div className="step-meta">{step.document.whereToGet} • <Clock size={11} style={{ verticalAlign: -1 }} /> {step.document.turnaroundDays === 0 ? 'Instant' : `~${step.document.turnaroundDays} days`}</div>
                  </div>
                  <button type="button" className="btn btn-sm" onClick={() => onToggleDoc(step.documentId)}><Check size={13} />Mark obtained</button>
                </div>
                <p style={{ margin: '8px 0 6px', fontSize: 12.5, color: 'var(--ink-secondary)' }}><strong>Tip:</strong> {step.document.tip}</p>
                <div className="step-tags">
                  {step.newlyUnlockedCount > 0 ? <span className="badge badge-emerald">Unlocks {step.newlyUnlockedCount} item{step.newlyUnlockedCount > 1 ? 's' : ''} ({formatInrCompact(step.marginalValueInr)})</span> : <span className="badge badge-indigo">Prerequisite for {step.partiallyHelpsIds.length} item{step.partiallyHelpsIds.length > 1 ? 's' : ''}</span>}
                  {(step.newlyUnlockedCount > 0 ? step.newlyUnlockedIds : step.partiallyHelpsIds.slice(0, 3)).map((id) => {
                    const item = oppMap.get(id);
                    return item ? <button key={id} type="button" className="persona-chip" onClick={() => onInspectById(id)} style={{ padding: '2px 8px', fontSize: 11 }}>{item.opportunity.title}</button> : null;
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
        <aside className="panel" style={{ padding: 16 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 15, margin: '0 0 4px' }}>Your Document Wallet ({ownedDocs.size}/{DOCUMENT_LIST.length})</h2>
          <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--ink-muted)' }}>Stored strictly in your browser (localStorage).</p>
          <div className="owned-grid">
            {DOCUMENT_LIST.map((doc) => {
              const owned = ownedDocs.has(doc.id);
              return (
                <button key={doc.id} type="button" className={`owned-toggle ${owned ? 'owned' : ''}`} onClick={() => onToggleDoc(doc.id)}>
                  <div><div style={{ fontWeight: 600, fontSize: 12.5 }}>{doc.shortName}</div><div style={{ fontSize: 11, opacity: 0.78 }}>{doc.turnaroundDays === 0 ? 'Instant' : `~${doc.turnaroundDays}d`} • Effort {doc.effortScore}/5</div></div>
                  <span className={owned ? 'badge badge-emerald' : 'badge badge-slate'}>{owned ? 'Ready' : 'Need'}</span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
