import { AlertTriangle, ArrowRightLeft, CheckCircle2, Clock, ShieldAlert, XCircle } from 'lucide-react';
import type { VerificationRecord } from '../types/domain.js';

interface TrustBadgeProps { record?: VerificationRecord; compact?: boolean; }

export function TrustBadge({ record, compact }: TrustBadgeProps) {
  const status = record?.status ?? 'pending';
  const config = {
    verified: { className: 'badge badge-emerald', label: compact ? 'Verified' : 'Link Verified', Icon: CheckCircle2 },
    redirected: { className: 'badge badge-sky', label: compact ? 'Redirect' : 'Verified (Redirect)', Icon: ArrowRightLeft },
    protected: { className: 'badge badge-amber', label: compact ? 'Bot-Protected' : 'Protected Portal', Icon: ShieldAlert },
    changed: { className: 'badge badge-indigo', label: compact ? 'Changed' : 'Content Changed', Icon: AlertTriangle },
    broken: { className: 'badge badge-rose', label: compact ? 'Broken' : 'Link Error', Icon: XCircle },
    pending: { className: 'badge badge-slate', label: compact ? 'Pending' : 'Pending Check', Icon: Clock },
  }[status];
  const { Icon } = config;
  const tooltip = record
    ? `${record.note}${record.checkedAt ? ` • Checked ${new Date(record.checkedAt).toLocaleDateString('en-IN')}` : ''}`
    : 'Run `npm run verify:links` to populate live HTTP checks.';
  return <span className={config.className} title={tooltip}><Icon size={12} />{config.label}</span>;
}
