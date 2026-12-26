import { Bookmark, Calendar, ExternalLink, FileText, Sparkles } from 'lucide-react';
import type { EligibilityResult, OpportunityCategory, VerificationRecord } from '../types/domain.js';
import { TrustBadge } from './TrustBadge.js';

interface OpportunityCardProps {
  result: EligibilityResult;
  verification?: VerificationRecord;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onInspect: (result: EligibilityResult) => void;
}

export const CATEGORY_LABELS: Record<OpportunityCategory, { label: string; className: string }> = {
  govt_scheme: { label: 'Govt Scheme', className: 'badge badge-sky' },
  scholarship_govt: { label: 'Govt Scholarship', className: 'badge badge-indigo' },
  scholarship_private: { label: 'Private / CSR', className: 'badge badge-slate' },
  student_perk: { label: 'Student Perk', className: 'badge badge-emerald' },
};

export function OpportunityCard({ result, verification, isSaved, onToggleSave, onInspect }: OpportunityCardProps) {
  const { opportunity, status, missingDocuments, failed, unknown } = result;
  const cat = CATEGORY_LABELS[opportunity.category];
  const statusPill = status === 'eligible'
    ? { className: 'badge badge-emerald', label: 'Eligible' }
    : status === 'almost' ? { className: 'badge badge-amber', label: 'Almost Eligible' }
    : { className: 'badge badge-slate', label: 'Not Eligible' };
  const helperLine = status === 'almost'
    ? unknown.length > 0 ? `Check needed: ${unknown[0].reason}` : failed[0]?.reason
    : status === 'not_eligible' ? failed[0]?.reason : null;

  return (
    <article className={`opp-card status-${status}`}>
      <div className="opp-top">
        <div className="badge-row">
          <span className={statusPill.className}>{statusPill.label}</span>
          <span className={cat.className}>{cat.label}</span>
          <span className="badge badge-slate">{opportunity.regionTag}</span>
        </div>
        <TrustBadge record={verification} compact />
      </div>
      <div>
        <h3 className="opp-title">{opportunity.title}</h3>
        <div className="opp-provider">{opportunity.provider}</div>
      </div>
      <p className="opp-summary">{opportunity.summary}</p>
      <div className="opp-value-bar">
        <span className="opp-value-main">{opportunity.value.displayLabel}</span>
        <span className="opp-deadline">
          <Calendar size={12} />
          {opportunity.deadline.nextDate
            ? `Due ${new Date(opportunity.deadline.nextDate + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
            : 'Rolling'}
        </span>
      </div>
      {helperLine && <div className={`opp-reason ${status === 'not_eligible' ? 'fail' : ''}`}>{helperLine}</div>}
      <div className="opp-footer">
        <span className="opp-docs-meta">
          <FileText size={13} />
          {missingDocuments.length === 0 ? <span style={{ color: 'var(--emerald)', fontWeight: 600 }}>All docs ready</span> : <span>Needs <strong>{missingDocuments.length}</strong> more doc{missingDocuments.length > 1 ? 's' : ''}</span>}
        </span>
        <div className="opp-actions">
          <button type="button" className={`btn btn-sm ${isSaved ? 'btn-saved' : ''}`} onClick={() => onToggleSave(opportunity.id)} aria-label={isSaved ? 'Remove bookmark' : 'Save opportunity'}>
            <Bookmark size={13} fill={isSaved ? 'currentColor' : 'none'} />{isSaved ? 'Saved' : 'Save'}
          </button>
          <button type="button" className="btn btn-sm" onClick={() => onInspect(result)}><Sparkles size={13} />Proof</button>
          <a className="btn btn-sm btn-primary" href={opportunity.officialUrl} target="_blank" rel="noopener noreferrer">Apply<ExternalLink size={12} /></a>
        </div>
      </div>
    </article>
  );
}
