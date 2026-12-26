import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileSearch, HelpCircle, Plus, Trash2, XCircle } from 'lucide-react';
import { DOCUMENTS_CATALOG } from '../data/documents.js';
import { evaluateOpportunity } from '../engine/eligibility.js';
import { draftToOpportunity, parseCircularText } from '../engine/parser.js';
import type { DocumentId, Opportunity, StudentProfile } from '../types/domain.js';

interface RuleParserViewProps {
  profile: StudentProfile;
  ownedDocs: Set<DocumentId>;
  customOpportunities: Opportunity[];
  onAddCustom: (opp: Opportunity) => void;
  onRemoveCustom: (id: string) => void;
}

const SAMPLE_CIRCULAR = `State Technical Merit Scholarship 2027
Open exclusively to girl students domiciled in Maharashtra pursuing first-year B.Tech/BE in an AICTE-approved institution.
Annual family income shall not exceed ₹4.5 lakh from all sources.
Applicants must have scored at least 75% marks in Class 12.
Scholarship grant of ₹40,000 per annum via Aadhaar-seeded DBT bank account.
Required: Bonafide certificate, fee receipt, income certificate.
Last date to apply: 28 February 2027.`;

export function RuleParserView({ profile, ownedDocs, customOpportunities, onAddCustom, onRemoveCustom }: RuleParserViewProps) {
  const [rawText, setRawText] = useState(SAMPLE_CIRCULAR);
  const [officialUrl, setOfficialUrl] = useState('https://scholarships.gov.in');
  const [justAdded, setJustAdded] = useState<string | null>(null);

  const draft = useMemo(() => parseCircularText(rawText), [rawText]);
  const previewOpp = useMemo(() => draftToOpportunity(draft, officialUrl), [draft, officialUrl]);
  const previewEval = useMemo(() => evaluateOpportunity(previewOpp, profile, ownedDocs), [previewOpp, profile, ownedDocs]);

  const handleSave = () => {
    const opp = draftToOpportunity(draft, officialUrl);
    onAddCustom(opp);
    setJustAdded(opp.title);
    setTimeout(() => setJustAdded(null), 3000);
  };

  return (
    <div>
      <div className="hero-strip">
        <div>
          <h1>Circular Text &rarr; Instant Eligibility Check</h1>
          <p>Paste any messy scholarship notice or government circular paragraph. Our zero-API local parser extracts income caps, marks cutoffs, state/gender/category rules, deadlines, and required documents with exact quote citations.</p>
        </div>
        <button type="button" className="btn" onClick={() => setRawText(SAMPLE_CIRCULAR)}>Load sample circular</button>
      </div>
      <div className="plan-layout">
        <div className="panel" style={{ padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
            <FileSearch size={16} color="var(--accent)" /><strong style={{ fontFamily: 'var(--font-display)', fontSize: 15 }}>Paste Official Notice / PDF Text</strong>
          </div>
          <textarea aria-label="Scholarship circular text" value={rawText} onChange={(e) => setRawText(e.target.value)} rows={9} style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid var(--border-strong)', fontSize: 13.5, lineHeight: 1.55, resize: 'vertical', outline: 'none' }} />
          <div className="field" style={{ marginTop: 12 }}>
            <label htmlFor="parser-url">Source URL (optional)</label>
            <input id="parser-url" type="text" value={officialUrl} onChange={(e) => setOfficialUrl(e.target.value)} placeholder="https://..." />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Runs 100% locally in your browser (zero API key).</span>
            <button type="button" className="btn btn-primary" disabled={draft.extractedRules.length === 0} onClick={handleSave}><Plus size={14} />Add to My Match &amp; Calendar</button>
          </div>
          {justAdded && <div className="callout callout-indigo" style={{ marginTop: 12, marginBottom: 0 }}><CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} /><span>Added <strong>{justAdded}</strong> locally. Check <strong>Match</strong>, <strong>Document Plan</strong>, or <strong>Calendar</strong>!</span></div>}
          {customOpportunities.length > 0 && (
            <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
              <strong style={{ fontSize: 13, fontFamily: 'var(--font-display)' }}>Saved Custom Circulars ({customOpportunities.length})</strong>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                {customOpportunities.map((item) => (
                  <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '8px 11px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-elevated)' }}>
                    <div><div style={{ fontWeight: 600, fontSize: 13 }}>{item.title}</div><div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{item.value.displayLabel} • {item.rules.length} extracted rule(s)</div></div>
                    <button type="button" className="btn btn-sm" onClick={() => onRemoveCustom(item.id)} aria-label={`Remove ${item.title}`}><Trash2 size={13} /></button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <aside className="panel" style={{ padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: 15 }}>Live Verdict vs. Your Profile</strong>
            <span className={previewEval.status === 'eligible' ? 'badge badge-emerald' : previewEval.status === 'almost' ? 'badge badge-amber' : 'badge badge-slate'}>
              {previewEval.status === 'eligible' ? 'Eligible' : previewEval.status === 'almost' ? 'Almost' : 'Not Eligible'}
            </span>
          </div>
          <div className="opp-value-bar" style={{ marginBottom: 12 }}>
            <div><div style={{ fontSize: 11, color: 'var(--ink-muted)', fontWeight: 600 }}>DETECTED VALUE</div><div className="opp-value-main">{previewOpp.value.displayLabel}</div></div>
            <div style={{ textAlign: 'right' }}><div style={{ fontSize: 11, color: 'var(--ink-muted)', fontWeight: 600 }}>DEADLINE</div><div style={{ fontSize: 12.5, fontWeight: 600 }}>{draft.detectedDeadlineIso ?? 'Not found'}</div></div>
          </div>
          <div className="rule-list">
            {[...previewEval.passed, ...previewEval.unknown, ...previewEval.failed].map((ev) => (
              <div key={ev.rule.id} className={`rule-item ${ev.status}`}>
                <div className="rule-head">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {ev.status === 'pass' ? <CheckCircle2 size={13} color="var(--emerald)" /> : ev.status === 'fail' ? <XCircle size={13} color="var(--rose)" /> : <HelpCircle size={13} color="var(--amber)" />}
                    {ev.rule.label}
                  </span>
                  <span className="mono" style={{ fontSize: 10.5 }}>{ev.status.toUpperCase()}</span>
                </div>
                <div className="rule-citation">{ev.rule.citation}</div>
              </div>
            ))}
          </div>
          {draft.detectedDocs.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 6 }}>DETECTED DOCUMENTS</div>
              <div className="badge-row">{draft.detectedDocs.map((id) => <span key={id} className="badge badge-indigo">{DOCUMENTS_CATALOG[id]?.shortName ?? id}</span>)}</div>
            </div>
          )}
          {draft.warnings.length > 0 && <div className="callout callout-amber" style={{ marginTop: 12, marginBottom: 0, fontSize: 12 }}><AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} /><span>{draft.warnings[0]}</span></div>}
        </aside>
      </div>
    </div>
  );
}
