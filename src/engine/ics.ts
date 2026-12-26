import type { Opportunity } from '../types/domain.js';

function escapeIcsText(input: string): string {
  return input.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}
function formatIcsDate(isoDate: string): string { return isoDate.replace(/-/g, ''); }
function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
function formatUtcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export function generateIcsCalendar(opportunities: Opportunity[], now = new Date()): string {
  const dated = opportunities.filter((o) => Boolean(o.deadline.nextDate));
  const dtstamp = formatUtcStamp(now);
  const lines: string[] = [
    'BEGIN:VCALENDAR', 'VERSION:2.0',
    'PRODID:-//SchemeStack India//Student Eligibility Engine//EN',
    'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:SchemeStack Deadlines',
  ];

  for (const opp of dated) {
    const startDate = opp.deadline.nextDate!;
    const endDate = addDaysIso(startDate, 1);
    const descriptionParts = [
      `${opp.provider} — ${opp.value.displayLabel}`,
      `Portal: ${opp.portalName}`,
      `Official link: ${opp.officialUrl}`,
      opp.deadline.indicativeNote ? `Note: ${opp.deadline.indicativeNote}` : '',
    ].filter(Boolean);

    lines.push(
      'BEGIN:VEVENT',
      `UID:${opp.id}-${formatIcsDate(startDate)}@schemestack.local`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${formatIcsDate(startDate)}`,
      `DTEND;VALUE=DATE:${formatIcsDate(endDate)}`,
      `SUMMARY:${escapeIcsText(`Deadline: ${opp.title}`)}`,
      `DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`,
      `URL:${opp.officialUrl}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-P7D',
      `DESCRIPTION:${escapeIcsText(`7 days left: ${opp.title}`)}`, 'END:VALARM',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-P2D',
      `DESCRIPTION:${escapeIcsText(`2 days left: ${opp.title}`)}`, 'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

export function triggerIcsDownload(filename: string, icsContent: string): void {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
