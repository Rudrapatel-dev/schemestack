import { useMemo, useState } from 'react';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import type { Opportunity, VerificationSnapshot, VerificationStatus } from '../types/domain.js';
import { TrustBadge } from './TrustBadge.js';

interface RadarViewProps { opportunities: Opportunity[]; snapshot: VerificationSnapshot; }

export function RadarView({ opportunities, snapshot }: RadarViewProps) {
  const [filter, setFilter] = useState<'all' | VerificationStatus>('all');
  const counts = useMemo(() => {
    const map: Record<VerificationStatus, number> = { verified: 0, redirected: 0, protected: 0, changed: 0, broken: 0, pending: 0 };
    for (const opp of opportunities) map[snapshot.records[opp.id]?.status ?? 'pending']++;
    return map;
  }, [opportunities, snapshot]);
  const rows = useMemo(() => opportunities.filter((opp) => filter === 'all' || (snapshot.records[opp.id]?.status ?? 'pending') === filter), [opportunities, snapshot, filter]);

  return (
    <div>
      <div className="hero-strip">
        <div><h1>Verification &amp; Freshness Radar</h1><p>Every official link is checked automatically on a weekly schedule — tracking HTTP status, redirects, latency, and content changes so you never rely on dead portals.</p></div>
        <div style={{ fontSize: 12, color: 'var(--ink-muted)', textAlign: 'right' }}>
          <div>Last checked: <strong>{snapshot.generatedAt ? new Date(snapshot.generatedAt).toLocaleString('en-IN') : 'Pending first check'}</strong></div>
          <div style={{ fontSize: 11.5 }}>Automatic weekly monitoring</div>
        </div>
      </div>
      <div className="kpi-grid">
        <div className="kpi-card"><div className="kpi-label">Verified HTTP 2xx</div><div className="kpi-value emerald">{counts.verified + counts.redirected}</div><div className="kpi-sub">{counts.verified} direct • {counts.redirected} redirects</div></div>
        <div className="kpi-card"><div className="kpi-label">Bot-Protected / TLS</div><div className="kpi-value" style={{ color: 'var(--amber)' }}>{counts.protected}</div><div className="kpi-sub">403/TLS blocks common on govt portals</div></div>
        <div className="kpi-card"><div className="kpi-label">Content Hash Changed</div><div className="kpi-value accent">{counts.changed}</div><div className="kpi-sub">Triggers manual rule/deadline review</div></div>
        <div className="kpi-card"><div className="kpi-label">Broken / Unchecked</div><div className="kpi-value" style={{ color: counts.broken > 0 ? 'var(--rose)' : 'var(--ink)' }}>{counts.broken + counts.pending}</div><div className="kpi-sub">{counts.broken} error • {counts.pending} pending</div></div>
      </div>
      <div className="callout callout-sky">
        <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <div><strong>How we verify links honestly:</strong> Many Indian government and Cloudflare-protected portals block automated checks even when they work normally in a browser. Rather than showing a fake green badge, we label them <strong>Protected Portal</strong>.</div>
      </div>
      <div className="toolbar">
        <div className="seg-tabs" style={{ flexWrap: 'wrap' }}>
          {(['all', 'verified', 'redirected', 'protected', 'changed', 'broken', 'pending'] as const).map((key) => (
            <button key={key} type="button" className={`seg-tab ${filter === key ? 'active' : ''}`} onClick={() => setFilter(key)}>
              {key === 'all' ? 'All' : key.charAt(0).toUpperCase() + key.slice(1)}<span className="seg-count">{key === 'all' ? opportunities.length : counts[key]}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Status</th><th>Opportunity / Portal</th><th>HTTP</th><th>Latency</th><th>Hash Prefix</th><th>Note</th></tr></thead>
            <tbody>
              {rows.map((opp) => {
                const rec = snapshot.records[opp.id];
                return (
                  <tr key={opp.id}>
                    <td><TrustBadge record={rec} compact /></td>
                    <td><div style={{ fontWeight: 600 }}>{opp.title}</div><a href={opp.officialUrl} target="_blank" rel="noopener noreferrer" className="mono" style={{ fontSize: 11.5, color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>{opp.officialUrl}<ExternalLink size={11} /></a></td>
                    <td className="mono">{rec?.httpCode ?? '—'}</td>
                    <td className="mono">{rec?.latencyMs != null ? `${rec.latencyMs}ms` : '—'}</td>
                    <td className="mono">{rec?.contentHash ?? '—'}</td>
                    <td style={{ fontSize: 12, color: 'var(--ink-secondary)', maxWidth: 320 }}>{rec?.note ?? 'Not checked yet.'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
