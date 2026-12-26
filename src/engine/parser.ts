import type { DocumentId, EligibilityRule, IndianState, Opportunity } from '../types/domain.js';

export interface ParsedCircularDraft {
  rawText: string;
  detectedTitle: string;
  detectedCashInr: number;
  detectedDeadlineIso: string | null;
  detectedDocs: DocumentId[];
  extractedRules: EligibilityRule[];
  warnings: string[];
}

const STATE_KEYWORDS: Array<{ code: Exclude<IndianState, 'ALL'>; regex: RegExp; label: string }> = [
  { code: 'MH', regex: /\b(maharashtra|mahadbt)\b/i, label: 'Maharashtra' },
  { code: 'KA', regex: /\b(karnataka|ssp|vidyasiri)\b/i, label: 'Karnataka' },
  { code: 'WB', regex: /\b(west bengal|svmcm)\b/i, label: 'West Bengal' },
  { code: 'UP', regex: /\b(uttar pradesh|up scholarship|dashmottar)\b/i, label: 'Uttar Pradesh' },
  { code: 'TS', regex: /\b(telangana|epass|ts epass)\b/i, label: 'Telangana' },
  { code: 'GJ', regex: /\b(gujarat|digital gujarat|mysy)\b/i, label: 'Gujarat' },
  { code: 'TN', regex: /\b(tamil nadu|pudhumai|pudhalvan)\b/i, label: 'Tamil Nadu' },
  { code: 'NER', regex: /\b(north[- ]east|ner|assam|meghalaya|manipur|mizoram|nagaland|tripura|sikkim|arunachal)\b/i, label: 'North-Eastern Region' },
];

const MONTHS: Record<string, string> = {
  jan: '01', january: '01', feb: '02', february: '02', mar: '03', march: '03',
  apr: '04', april: '04', may: '05', jun: '06', june: '06', jul: '07', july: '07',
  aug: '08', august: '08', sep: '09', sept: '09', september: '09',
  oct: '10', october: '10', nov: '11', november: '11', dec: '12', december: '12',
};

function snippetAround(text: string, index: number, length: number): string {
  const start = Math.max(0, index - 28);
  const end = Math.min(text.length, index + length + 44);
  return (start > 0 ? '…' : '') + text.slice(start, end).replace(/\s+/g, ' ').trim() + (end < text.length ? '…' : '');
}

export function parseCircularText(rawInput: string): ParsedCircularDraft {
  const text = rawInput.trim();
  const rules: EligibilityRule[] = [];
  const docs = new Set<DocumentId>();
  const warnings: string[] = [];

  const firstLine = text.split(/\r?\n/).map((l) => l.trim()).find((l) => l.length > 4);
  const detectedTitle = firstLine
    ? firstLine.length > 72 ? firstLine.slice(0, 69) + '…' : firstLine
    : 'Custom Parsed Scheme';

  const incomeLakhMatch =
    /(?:income|earning)[^.\n]{0,45}?(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:lakh|lac|lpa|l\b)/i.exec(text) ??
    /(?:not exceed|up ?to|below|<=|≤)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:lakh|lac)/i.exec(text);
  const incomeNumMatch = /(?:income|earning)[^.\n]{0,45}?(?:₹|rs\.?|inr)\s*(\d[\d,]{4,})/i.exec(text);

  if (incomeLakhMatch) {
    const val = Number(incomeLakhMatch[1]);
    if (Number.isFinite(val) && val > 0 && val <= 50) {
      rules.push({
        id: 'parsed-income', field: 'annualIncomeLakh', op: 'lte', value: val,
        label: `Family income ≤ ₹${val}L`,
        citation: `Extracted quote: "${snippetAround(text, incomeLakhMatch.index, incomeLakhMatch[0].length)}"`,
        hard: true,
      });
      docs.add('income_cert');
    }
  } else if (incomeNumMatch) {
    const rupees = Number(incomeNumMatch[1].replace(/,/g, ''));
    if (Number.isFinite(rupees) && rupees >= 50000 && rupees <= 5000000) {
      const lakhs = Number((rupees / 100000).toFixed(2));
      rules.push({
        id: 'parsed-income', field: 'annualIncomeLakh', op: 'lte', value: lakhs,
        label: `Family income ≤ ₹${lakhs}L`,
        citation: `Extracted quote: "${snippetAround(text, incomeNumMatch.index, incomeNumMatch[0].length)}"`,
        hard: true,
      });
      docs.add('income_cert');
    }
  }

  const marksMatch = /(?:minimum|at least|scored|aggregate|>=|≥)[^.\n]{0,25}?(\d{2}(?:\.\d+)?)\s*%/i.exec(text) ??
    /(\d{2})\s*%\s*(?:marks|aggregate)/i.exec(text);
  if (marksMatch) {
    const pct = Number(marksMatch[1]);
    if (pct >= 35 && pct <= 99) {
      rules.push({
        id: 'parsed-marks', field: 'prevMarksPercent', op: 'gte', value: pct,
        label: `Minimum ${pct}% marks`,
        citation: `Extracted quote: "${snippetAround(text, marksMatch.index, marksMatch[0].length)}"`,
        hard: true,
      });
      docs.add('marksheets_12th');
    }
  }

  const femaleMatch = /\b(girl students?|female students?|women only|exclusively for girls)\b/i.exec(text);
  if (femaleMatch) {
    rules.push({
      id: 'parsed-gender', field: 'gender', op: 'eq', value: 'female',
      label: 'Female students only',
      citation: `Extracted quote: "${snippetAround(text, femaleMatch.index, femaleMatch[0].length)}"`,
      hard: true,
    });
  }

  const year1Match = /\b(first[- ]year|1st[- ]year|year 1)\b/i.exec(text);
  if (year1Match) {
    rules.push({
      id: 'parsed-year', field: 'year', op: 'eq', value: 1,
      label: 'First-year students',
      citation: `Extracted quote: "${snippetAround(text, year1Match.index, year1Match[0].length)}"`,
      hard: true,
    });
    docs.add('admission_letter');
  }

  for (const st of STATE_KEYWORDS) {
    const m = st.regex.exec(text);
    if (m) {
      rules.push({
        id: `parsed-state-${st.code.toLowerCase()}`, field: 'state', op: 'eq', value: st.code,
        label: `${st.label} domicile`,
        citation: `Extracted quote: "${snippetAround(text, m.index, m[0].length)}"`,
        hard: true,
      });
      docs.add('domicile_cert');
      break;
    }
  }

  const matchedCats: string[] = [];
  if (/\bSC\b/.test(text)) matchedCats.push('sc');
  if (/\bST\b/.test(text)) matchedCats.push('st');
  if (/\bOBC\b/i.test(text)) matchedCats.push('obc');
  if (/\bEWS\b/i.test(text)) matchedCats.push('ews');
  if (/\bminority\b/i.test(text)) matchedCats.push('minority');
  if (matchedCats.length > 0 && matchedCats.length <= 4) {
    rules.push({
      id: 'parsed-category', field: 'socialCategory', op: 'in', value: matchedCats,
      label: `Category: ${matchedCats.map((c) => c.toUpperCase()).join('/')}`,
      citation: `Category keywords detected in circular text.`,
      hard: true,
    });
    docs.add('category_cert');
  }

  const aicteMatch = /\baicte[- ]approved\b/i.exec(text);
  if (aicteMatch) {
    rules.push({
      id: 'parsed-aicte', field: 'aicteApproved', op: 'bool_is', value: true,
      label: 'AICTE-approved institution',
      citation: `Extracted quote: "${snippetAround(text, aicteMatch.index, aicteMatch[0].length)}"`,
      hard: true,
    });
  }

  let detectedCashInr = 0;
  const cashNumMatch = /(?:grant|award|scholarship|amount|stipend|benefit)[^.\n]{0,35}?(?:₹|rs\.?|inr)\s*(\d[\d,]{3,})/i.exec(text) ??
    /(?:₹|rs\.?|inr)\s*(\d[\d,]{3,})\s*(?:\/|\s*per\s*|\s*p\.a\.|\s*annum|\s*year)/i.exec(text);
  const cashLakhMatch = /(?:grant|award|scholarship|amount|up to)[^.\n]{0,25}?(?:₹|rs\.?|inr)\s*(\d+(?:\.\d+)?)\s*(?:lakh|lac)/i.exec(text);
  if (cashNumMatch) detectedCashInr = Number(cashNumMatch[1].replace(/,/g, '')) || 0;
  else if (cashLakhMatch) detectedCashInr = Math.round((Number(cashLakhMatch[1]) || 0) * 100000);

  let detectedDeadlineIso: string | null = null;
  const isoMatch = /\b(202[6-9]-\d{2}-\d{2})\b/.exec(text);
  const dmyMatch = /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(202[6-9])\b/i.exec(text);
  if (isoMatch) detectedDeadlineIso = isoMatch[1];
  else if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = MONTHS[dmyMatch[2].toLowerCase()];
    if (month) detectedDeadlineIso = `${dmyMatch[3]}-${month}-${day}`;
  }

  if (/\bbonafide\b/i.test(text)) docs.add('bonafide');
  if (/\baadhaar|dbt\b/i.test(text)) docs.add('aadhaar_bank');
  if (/\bfee receipt\b/i.test(text)) docs.add('fee_receipt');
  if (/\bcollege id|student id\b/i.test(text)) docs.add('college_id');
  if (/\b\.edu|\.ac\.in|institutional email\b/i.test(text)) docs.add('edu_email');
  if (/\budid|disability\b/i.test(text)) docs.add('disability_udid');
  if (/\bews\b/i.test(text)) docs.add('ews_cert');

  if (rules.length === 0) {
    warnings.push('No structured eligibility rules were matched — try pasting the full "Eligibility Criteria" paragraph.');
  } else {
    warnings.push('Heuristic local parser: always double-check extracted thresholds against the original official PDF.');
  }

  return { rawText: text, detectedTitle, detectedCashInr, detectedDeadlineIso, detectedDocs: Array.from(docs), extractedRules: rules, warnings };
}

export function draftToOpportunity(draft: ParsedCircularDraft, officialUrl: string): Opportunity {
  const safeUrl = /^https?:\/\//i.test(officialUrl.trim()) ? officialUrl.trim() : 'https://scholarships.gov.in';
  return {
    id: `custom-${Date.now()}`,
    title: draft.detectedTitle,
    provider: 'Custom Parsed Circular (Local)',
    category: 'scholarship_govt',
    regionTag: 'Custom',
    summary: draft.rawText.slice(0, 180) + (draft.rawText.length > 180 ? '…' : ''),
    officialUrl: safeUrl,
    portalName: 'User-imported notice',
    value: {
      annualCashInr: draft.detectedCashInr,
      estimatedPerkUsd: 0,
      displayLabel: draft.detectedCashInr > 0 ? `Est. ₹${draft.detectedCashInr.toLocaleString('en-IN')} / yr` : 'Amount not detected',
    },
    deadline: {
      type: draft.detectedDeadlineIso ? 'fixed' : 'rolling',
      nextDate: draft.detectedDeadlineIso ?? undefined,
      label: draft.detectedDeadlineIso ? `Parsed due ${draft.detectedDeadlineIso}` : 'Check original notice',
    },
    requiredDocuments: draft.detectedDocs.length > 0 ? draft.detectedDocs : ['college_id'],
    rules: draft.extractedRules,
    applicationSteps: [
      'Verify every extracted rule and deadline against the official circular PDF.',
      'Collect the required documents shown in your Document Plan.',
      'Apply directly on the official portal URL.',
    ],
    tags: ['Custom Parsed', 'Local Only'],
    caveat: 'Added locally via SchemeStack heuristic circular parser — verify before applying.',
    lastReviewedByHuman: new Date().toISOString().slice(0, 10),
  };
}
