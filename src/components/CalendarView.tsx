import { useMemo, useState } from 'react';
import { Calendar, Download, ExternalLink } from 'lucide-react';
import { generateIcsCalendar, triggerIcsDownload } from '../engine/ics.js';
import type { EligibilityResult } from '../types/domain.js';
import { CATEGORY_LABELS } from './OpportunityCard.js';

interface CalendarViewProps { results: EligibilityResult[]; savedIds: Set<string>; onInspect: (result: EligibilityResult) => void; }

function daysUntil(isoDate: string): number {
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m, d] = isoDate.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - todayUtc) / 86400000);
}

export function CalendarView({ results, savedIds, onInspect }: CalendarViewProps) {
  const [scope, setScope] = useState<'eligible' | 'saved' | 'all'>('eligible');
  const items = useMemo(() => {
    const filtered = results.filter((r) => scope === 'saved' ? savedIds.has(r.opportunity.id) : scope === 'eligible' ? r.status !== 'not_eligible' : true);
    const dated = filtered.filter((r) => Boolean(r.opportunity.deadline.nextDate)).sort((a, b) => (a.opportunity.deadline.nextDate ?? '').localeCompare(b.opportunity.deadline.nextDate ?? ''));
    const rolling = filtered.filter((r) => !r.opportunity.deadline.nextDate);
    return { dated, rolling };
  }, [results, savedIds, scope]);

  return (
    <div>
      <div className="hero-strip">
        <div><h1>Deadline Calendar &amp; .ics Export</h1><p>Export RFC 5545 calendar reminders (with 7-day and 2-day alerts) straight into Google Calendar, Apple Calendar, or Outlook.</p></div>
        <button type="button" className="btn btn-primary" disabled={items.dated.length === 0} onClick={() => triggerIcsDownload(`schemestack-${scope}-deadlines.ics`, generateIcsCalendar(items.dated.map((r) => r.opportunity)))}>
          <Download size={14} />Export {items.dated.length} Deadlines (.ics)
        </button>
      </div>
      <div className="toolbar">
        <div className="seg-tabs">
          <button type="button" className={`seg-tab ${scope === 'eligible' ? 'active' : ''}`} onClick={() => setScope('eligible')}>Eligible &amp; Almost</button>
          <button type="button" className={`seg-tab ${scope === 'saved' ? 'active' : ''}`} onClick={() => setScope('saved')}>Saved Bookmarks<span className="seg-count">{savedIds.size}</span></button>
          <button type="button" className={`seg-tab ${scope === 'all' ? 'active' : ''}`} onClick={() => setScope('all')}>Entire Catalog</button>
        </div>
      </div>
      <div className="panel" style={{ marginBottom: 18 }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}><Calendar size={16} color="var(--accent)" /><strong style={{ fontFamily: 'var(--font-display)' }}>Scheduled Deadlines ({items.dated.length})</strong></div>
        {items.dated.length === 0 ? <div style={{ padding: 28, textAlign: 'center', color: 'var(--ink-muted)' }}>No fixed deadlines in this view.</div> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Target Date</th><th>Countdown</th><th>Opportunity</th><th>Value</th><th>Action</th></tr></thead>
              <tbody>
                {items.dated.map((r) => {
                  const days = daysUntil(r.opportunity.deadline.nextDate!);
                  return (
                    <tr key={r.opportunity.id}>
                      <td className="mono" style={{ fontWeight: 600 }}>{r.opportunity.deadline.nextDate}</td>
                      <td><span className={days < 0 ? 'badge badge-slate' : days <= 21 ? 'badge badge-rose' : days <= 45 ? 'badge badge-amber' : 'badge badge-emerald'}>{days < 0 ? 'Past window' : `${days}d left`}</span></td>
                      <td><button type="button" onClick={() => onInspect(r)} style={{ border: 'none', background: 'none', padding: 0, fontWeight: 600, cursor: 'pointer', textAlign: 'left' }}>{r.opportunity.title}</button><div style={{ marginTop: 4 }}><span className={CATEGORY_LABELS[r.opportunity.category].className}>{CATEGORY_LABELS[r.opportunity.category].label}</span></div></td>
                      <td style={{ fontWeight: 600 }}>{r.opportunity.value.displayLabel}</td>
                      <td><a href={r.opportunity.officialUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm">Portal <ExternalLink size={12} /></a></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="panel">
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)' }}><strong style={{ fontFamily: 'var(--font-display)' }}>Rolling / Claim Anytime ({items.rolling.length})</strong></div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Opportunity</th><th>Category</th><th>Value</th><th>Action</th></tr></thead>
            <tbody>
              {items.rolling.map((r) => (
                <tr key={r.opportunity.id}>
                  <td style={{ fontWeight: 600 }}>{r.opportunity.title}</td>
                  <td><span className={CATEGORY_LABELS[r.opportunity.category].className}>{CATEGORY_LABELS[r.opportunity.category].label}</span></td>
                  <td style={{ fontWeight: 600 }}>{r.opportunity.value.displayLabel}</td>
                  <td><a href={r.opportunity.officialUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm">Claim <ExternalLink size={12} /></a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
