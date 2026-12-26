import { useState } from 'react';
import { AlertTriangle, CalendarPlus, CheckCircle2, Code2, ExternalLink, HelpCircle, X, XCircle } from 'lucide-react';
import { DOCUMENTS_CATALOG } from '../data/documents.js';
import { formatRuleExpression } from '../engine/eligibility.js';
import { generateIcsCalendar, triggerIcsDownload } from '../engine/ics.js';
import type { DocumentId, EligibilityResult, VerificationRecord } from '../types/domain.js';
import { CATEGORY_LABELS } from './OpportunityCard.js';
import { TrustBadge } from './TrustBadge.js';

interface OpportunityDrawerProps {
  result: EligibilityResult | null;
  ownedDocs: Set<DocumentId>;
  verification?: VerificationRecord;
  onToggleDoc: (docId: DocumentId) => void;
  onClose: () => void;
}

export function OpportunityDrawer({ result, ownedDocs, verification, onToggleDoc, onClose }: OpportunityDrawerProps) {
  const [showAst, setShowAst] = useState(false);
  if (!result) return null;
  const { opportunity, passed, failed, unknown, status } = result;
  const allEvaluations = [...passed, ...unknown, ...failed];
  const cat = CATEGORY_LABELS[opportunity.category];

  return (
    <div className="drawer-backdrop" role="dialog" aria-modal="true" aria-label={opportunity.title} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="drawer-panel">
        <div className="drawer-header">
          <div>
            <div className="badge-row" style={{ marginBottom: 8 }}>
              <span className={status === 'eligible' ? 'badge badge-emerald' : status === 'almost' ? 'badge badge-amber' : 'badge badge-slate'}>
                {status === 'eligible' ? 'Eligible' : status === 'almost' ? 'Almost Eligible' : 'Not Eligible'}
              </span>
              <span className={cat.className}>{cat.label}</span>
              <TrustBadge record={verification} compact />
            </div>
            <h2 className="opp-title" style={{ fontSize: 19 }}>{opportunity.title}</h2>
            <div className="opp-provider">{opportunity.provider} • {opportunity.portalName}</div>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close drawer"><X size={18} /></button>
        </div>
        <div className="drawer-body">
          <div className="opp-value-bar">
            <div>
              <div style={{ fontSize: 11, color: 'var(--ink-muted)', fontWeight: 600 }}>ESTIMATED VALUE</div>
              <div className="opp-value-main" style={{ fontSize: 16 }}>{opportunity.value.displayLabel}</div>
              {opportunity.value.durationNote && <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{opportunity.value.durationNote}</div>}
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11, color: 'var(--ink-muted)', fontWeight: 600 }}>DEADLINE CYCLE</div>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>{opportunity.deadline.label}</div>
              {opportunity.deadline.nextDate && <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>Target: {opportunity.deadline.nextDate}</div>}
            </div>
          </div>
          {(opportunity.exclusiveNote || opportunity.caveat) && (
            <div className="callout callout-amber" style={{ marginBottom: 0 }}>
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                {opportunity.exclusiveNote && <div><strong>Non-stackable rule:</strong> {opportunity.exclusiveNote}</div>}
                {opportunity.caveat && <div style={{ marginTop: opportunity.exclusiveNote ? 4 : 0 }}><strong>Note:</strong> {opportunity.caveat}</div>}
              </div>
            </div>
          )}
          <div className="drawer-section">
            <h3>
              <span>Deterministic Eligibility Proof</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowAst((v) => !v)} style={{ textTransform: 'none', letterSpacing: 0 }}>
                <Code2 size={13} />{showAst ? 'Hide rule logic' : 'View raw rules'}
              </button>
            </h3>
            <div className="rule-list">
              {allEvaluations.map((ev) => (
                <div key={ev.rule.id} className={`rule-item ${ev.status}`}>
                  <div className="rule-head">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {ev.status === 'pass' ? <CheckCircle2 size={14} color="var(--emerald)" /> : ev.status === 'fail' ? <XCircle size={14} color="var(--rose)" /> : <HelpCircle size={14} color="var(--amber)" />}
                      {ev.rule.label}
                    </span>
                    <span className="mono" style={{ fontSize: 11 }}>{ev.status.toUpperCase()}</span>
                  </div>
                  <div style={{ fontSize: 12.5, marginTop: 3 }}>{ev.reason}</div>
                  <div className="rule-citation">Source note: {ev.rule.citation}</div>
                </div>
              ))}
            </div>
            {showAst && (
              <pre className="code-block">{JSON.stringify(opportunity.rules.map((r) => ({ id: r.id, expr: formatRuleExpression(r), hard: r.hard !== false })), null, 2)}</pre>
            )}
          </div>
          <div className="drawer-section">
            <h3><span>Required Documents (Click to Mark Owned)</span></h3>
            <div className="doc-checklist">
              {opportunity.requiredDocuments.map((docId) => {
                const doc = DOCUMENTS_CATALOG[docId];
                const isOwned = ownedDocs.has(docId);
                return (
                  <div key={docId} className={`doc-check-row ${isOwned ? 'owned' : ''}`} onClick={() => onToggleDoc(docId)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggleDoc(docId); } }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{doc.name}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{doc.turnaroundDays === 0 ? 'Usually ready immediately' : `~${doc.turnaroundDays} day turnaround`} • {doc.whereToGet}</div>
                    </div>
                    <span className={isOwned ? 'badge badge-emerald' : 'badge badge-slate'}>{isOwned ? 'Have it' : 'Missing'}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="drawer-section">
            <h3><span>Application Steps</span></h3>
            <ol className="steps-list">{opportunity.applicationSteps.map((step, i) => <li key={i}>{step}</li>)}</ol>
          </div>
          <div className="drawer-section">
            <h3><span>Verification Radar Record</span></h3>
            <div style={{ padding: '11px 13px', borderRadius: 9, border: '1px solid var(--border)', background: 'var(--surface-elevated)', fontSize: 12.5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <span className="mono">{opportunity.officialUrl}</span><TrustBadge record={verification} compact />
              </div>
              <div style={{ color: 'var(--ink-muted)', marginTop: 6 }}>
                {verification ? `${verification.note} (Hash: ${verification.contentHash ?? 'n/a'} • Latency: ${verification.latencyMs ?? '—'}ms)` : 'Scheduled automated link verification pending.'}
              </div>
              <div style={{ color: 'var(--ink-muted)', marginTop: 4, fontSize: 11.5 }}>Rules last manually reviewed: {opportunity.lastReviewedByHuman}</div>
            </div>
          </div>
        </div>
        <div className="drawer-footer">
          <div>
            {opportunity.deadline.nextDate && (
              <button type="button" className="btn" onClick={() => triggerIcsDownload(`${opportunity.id}-deadline.ics`, generateIcsCalendar([opportunity]))}>
                <CalendarPlus size={14} />Export .ics reminder
              </button>
            )}
          </div>
          <a className="btn btn-primary" href={opportunity.officialUrl} target="_blank" rel="noopener noreferrer">Open official portal<ExternalLink size={14} /></a>
        </div>
      </div>
    </div>
  );
}
