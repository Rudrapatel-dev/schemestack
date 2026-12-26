import type { DocumentId } from '../types/domain.js';
import { parseCircularText, type ParsedCircularDraft } from './parser.js';

export interface DocumentApplicationSummary {
  fileName: string;
  pageCount: number | null;
  wordCount: number;
  estimatedReadMinutesSaved: number;
  tldr: string;
  amountLabel: string;
  deadlineLabel: string;
  portalUrls: string[];
  eligibilityPoints: string[];
  actionSteps: string[];
  importantWarnings: string[];
  extraDates: string[];
  requiredDocuments: DocumentId[];
  parsedDraft: ParsedCircularDraft;
}

const NOISE_LINE_RE = /^(page\s+\d+(\s+of\s+\d+)?|copyright|all rights reserved|disclaimer|signature|dated:?|ref\.?\s*no|circular\s*no|header|footer|table of contents|---+)$/i;

const ELIGIBILITY_RE =
  /\b(eligib|must be|only for|open to|exclusively|domicile|resident|income|not exceed|below|percentile|minimum|at least|aggregate|marks|cgpa|first[- ]year|1st[- ]year|diploma|undergraduate|postgraduate|b\.?\s*tech|b\.?\s*e\.?|aicte|regular|full[- ]time|female|girl|sc|st|obc|ews|minority|pwd|disability|orphan|martyr)\b/i;

const ACTION_RE =
  /\b(apply|submit|register|upload|login|log in|portal|website|visit|download|complete|forward|verify|verification|e-?kyc|otr|one[- ]time registration|send|hard copy|nodal officer|spoc|email|before)\b/i;

const WARNING_RE =
  /\b(not be receiving|other scholarship|concurrent|dual|only one|cannot be combined|non[- ]stack|max(?:imum)?\s+two|2 girl|aadhaar[- ]?seeded|dbt|npci|joint account|rejected|incomplete|mandatory|forfeit|reimburs|renewal|crisis|preference|false information|misleading|fake|no fee|free of cost|bank account)\b/i;

const DOC_PHRASE_PATTERNS: Array<{ id: DocumentId; re: RegExp }> = [
  { id: 'income_cert', re: /\bincome\s+(?:certificate|proof|declaration)\b/i },
  { id: 'domicile_cert', re: /\b(?:domicile|residence|nativity)\s*(?:certificate|proof)?\b/i },
  { id: 'bonafide', re: /\bbonafide(?:\s+certificate)?\b/i },
  { id: 'fee_receipt', re: /\b(?:fee|tuition)\s*(?:receipt|structure)\b/i },
  { id: 'admission_letter', re: /\b(?:allotment|admission|joining|counseling)\s*(?:letter|order|card|confirmation)\b/i },
  { id: 'marksheets_12th', re: /\b(?:class\s*(?:10|12|xii|x)|10th|12th|hsc|ssc|board)\s*(?:mark\s*sheet|certificate|result|marks)\b/i },
  { id: 'prev_sem_marksheet', re: /\b(?:previous|last|semester|annual)\s*(?:mark\s*sheet|grade\s*sheet|transcript|result)\b/i },
  { id: 'aadhaar_bank', re: /\b(?:aadhaar|bank\s*(?:passbook|account)|dbt|npci|cancelled\s*cheque)\b/i },
  { id: 'category_cert', re: /\b(?:caste|community|sc\/st|obc[- ]?ncl|minority)\s*(?:certificate|proof)\b/i },
  { id: 'ews_cert', re: /\bews\s*(?:certificate|asset)\b/i },
  { id: 'disability_udid', re: /\b(?:udid|disability|pwd)\s*(?:card|certificate)\b/i },
  { id: 'college_id', re: /\b(?:college|student|institute)\s*(?:id|identity)\s*(?:card)?\b/i },
  { id: 'edu_email', re: /\b(?:\.edu|\.ac\.in|institutional\s+email|college\s+email)\b/i },
  { id: 'crisis_proof', re: /\b(?:death\s+certificate|medical\s+record|martyr|orphan|crisis\s+proof)\b/i },
  { id: 'github_account', re: /\bgithub\s*(?:account|student)\b/i },
];

function splitSentences(raw: string): string[] {
  const cleaned = raw
    .replace(/\r/g, '\n')
    .replace(/[•●▪‣]/g, '\n')
    .replace(/\t+/g, ' ')
    .replace(/[ ]{2,}/g, ' ');

  const chunks = cleaned.split(/\n+|(?<=[.!?])\s+(?=[A-Z₹0-9])/);
  const seen = new Set<string>();
  const out: string[] = [];

  for (const chunk of chunks) {
    const s = chunk.replace(/^\s*[-*)\d.]+\s*/, '').replace(/\s+/g, ' ').trim();
    if (s.length < 18 || s.length > 260) continue;
    if (NOISE_LINE_RE.test(s)) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out;
}

function extractUrls(text: string): string[] {
  const urls = new Set<string>();
  const fullRe = /https?:\/\/[^\s,;)>"']+/gi;
  for (const m of text.matchAll(fullRe)) {
    urls.add(m[0].replace(/[.)]+$/, ''));
  }
  const bareGovRe = /\b(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:gov\.in|nic\.in|ac\.in|edu\.in|co\.in|org|edu)(?:\/[^\s,;)>"']*)?/gi;
  for (const m of text.matchAll(bareGovRe)) {
    const raw = m[0].replace(/[.)]+$/, '');
    if (raw.includes('@')) continue; // skip emails
    const normalized = `https://${raw}`;
    if (![...urls].some((u) => u.includes(raw))) {
      urls.add(normalized);
    }
  }
  return Array.from(urls).slice(0, 5);
}

function extractDates(text: string): string[] {
  const found = new Set<string>();
  const patterns = [
    /\b\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+202[5-9]\b/gi,
    /\b202[5-9]-\d{2}-\d{2}\b/g,
    /\b\d{1,2}[/-]\d{1,2}[/-]202[5-9]\b/g,
  ];
  for (const re of patterns) {
    for (const m of text.matchAll(re)) found.add(m[0]);
  }
  return Array.from(found).slice(0, 5);
}

function scoreSentence(sentence: string, regex: RegExp): number {
  const matches = sentence.match(new RegExp(regex.source, 'gi'));
  let score = matches ? matches.length * 2 : 0;
  if (/\d/.test(sentence)) score += 1;
  if (/₹|rs\.?|inr|%|lakh|deadline|last date|portal|mandatory/i.test(sentence)) score += 2;
  // Slightly prefer crisp mid-length bullets
  if (sentence.length >= 35 && sentence.length <= 165) score += 1;
  return score;
}

/**
 * Summarizes an uploaded scholarship/scheme/perk document into ONLY the
 * application-essential facts — zero LLM API required, 100% deterministic.
 */
export function summarizeUploadedDocument(
  rawText: string,
  fileName: string,
  pageCount: number | null = null,
): DocumentApplicationSummary {
  const text = rawText.trim();
  const words = text ? text.split(/\s+/).length : 0;
  const estimatedReadMinutesSaved = Math.max(1, Math.round(words / 220));

  const parsedDraft = parseCircularText(text);
  const sentences = splitSentences(text);
  const portalUrls = extractUrls(text);
  const extraDates = extractDates(text);

  // Merge doc detections from parser + broader document regexes
  const docsSet = new Set<DocumentId>(parsedDraft.detectedDocs);
  for (const { id, re } of DOC_PHRASE_PATTERNS) {
    if (re.test(text)) docsSet.add(id);
  }
  const requiredDocuments = Array.from(docsSet);

  // Eligibility bullets: prioritize exact rule citations, then top eligibility sentences
  const ruleLines = parsedDraft.extractedRules.map((r) => r.label);
  const rankedEligibility = sentences
    .filter((s) => ELIGIBILITY_RE.test(s))
    .map((s) => ({ s, score: scoreSentence(s, ELIGIBILITY_RE) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((x) => x.s);

  const eligibilityPoints = Array.from(new Set([...rankedEligibility, ...ruleLines])).slice(0, 5);

  // How-to-apply / action bullets only
  const actionSteps = sentences
    .filter((s) => ACTION_RE.test(s) && !NOISE_LINE_RE.test(s))
    .map((s) => ({ s, score: scoreSentence(s, ACTION_RE) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.s);

  // Warnings / fine print
  const importantWarnings = sentences
    .filter((s) => WARNING_RE.test(s))
    .map((s) => ({ s, score: scoreSentence(s, WARNING_RE) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.s);

  const amountLabel =
    parsedDraft.detectedCashInr > 0
      ? `₹${parsedDraft.detectedCashInr.toLocaleString('en-IN')}`
      : 'Not clearly stated';

  const deadlineLabel =
    parsedDraft.detectedDeadlineIso ?? extraDates[0] ?? 'Not clearly stated';

  // Build crisp 1-2 line TL;DR with only actionable facts
  const tldrParts: string[] = [];
  if (parsedDraft.detectedCashInr > 0) {
    tldrParts.push(`Offers ${amountLabel}`);
  }
  if (requiredDocuments.length > 0) {
    tldrParts.push(`needs ${requiredDocuments.length} document${requiredDocuments.length === 1 ? '' : 's'}`);
  }
  if (parsedDraft.detectedDeadlineIso || extraDates[0]) {
    tldrParts.push(`key date: ${deadlineLabel}`);
  }
  if (parsedDraft.extractedRules.length > 0) {
    tldrParts.push(`${parsedDraft.extractedRules.length} eligibility rule${parsedDraft.extractedRules.length === 1 ? '' : 's'} detected`);
  }

  const tldr =
    tldrParts.length > 0
      ? `${parsedDraft.detectedTitle}: ${tldrParts.join(' • ')}.`
      : `Extracted key text from ${fileName}. Review the bullets below and verify on the official portal.`;

  return {
    fileName,
    pageCount,
    wordCount: words,
    estimatedReadMinutesSaved,
    tldr,
    amountLabel,
    deadlineLabel,
    portalUrls,
    eligibilityPoints,
    actionSteps,
    importantWarnings,
    extraDates,
    requiredDocuments,
    parsedDraft,
  };
}

export function formatSummaryAsText(summary: DocumentApplicationSummary): string {
  const lines = [
    `📄 ${summary.parsedDraft.detectedTitle}`,
    `Source file: ${summary.fileName}`,
    `• Benefit/Amount: ${summary.amountLabel}`,
    `• Deadline/Date: ${summary.deadlineLabel}`,
    '',
    '✅ Who Can Apply / Eligibility:',
    ...(summary.eligibilityPoints.length > 0
      ? summary.eligibilityPoints.map((p) => `  - ${p}`)
      : ['  - Not clearly found; verify full notice.']),
    '',
    '🧾 Required Documents:',
    summary.requiredDocuments.length > 0
      ? `  - ${summary.requiredDocuments.join(', ')}`
      : '  - Not explicitly listed in text.',
    '',
    '🚀 How to Apply:',
    ...(summary.actionSteps.length > 0
      ? summary.actionSteps.map((a) => `  - ${a}`)
      : ['  - Check the official portal link below.']),
  ];
  if (summary.importantWarnings.length > 0) {
    lines.push('', '⚠️ Important Notes:', ...summary.importantWarnings.map((w) => `  - ${w}`));
  }
  if (summary.portalUrls.length > 0) {
    lines.push('', '🔗 Portal Link(s):', ...summary.portalUrls.map((u) => `  - ${u}`));
  }
  return lines.join('\n');
}
