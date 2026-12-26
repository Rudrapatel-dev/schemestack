import type {
  CriterionEvaluation,
  DocumentId,
  EligibilityResult,
  EligibilityRule,
  EligibilityStatus,
  Opportunity,
  StudentProfile,
} from '../types/domain.js';
import { getComparableAnnualInr } from './value.js';

const STATE_LABELS: Record<string, string> = {
  MH: 'Maharashtra', KA: 'Karnataka', WB: 'West Bengal', UP: 'Uttar Pradesh',
  TN: 'Tamil Nadu', DL: 'Delhi', GJ: 'Gujarat', RJ: 'Rajasthan',
  TS: 'Telangana', AP: 'Andhra Pradesh', KL: 'Kerala', MP: 'Madhya Pradesh',
  BR: 'Bihar', NER: 'North-Eastern Region', OTHER: 'Other State/UT',
};

const BRANCH_LABELS: Record<string, string> = {
  cse_it: 'CS / IT / Software', ece_ee: 'ECE / Electrical',
  mech_civil: 'Mechanical / Civil', other_eng: 'Other Engineering',
  non_eng: 'Non-Engineering',
};

const CATEGORY_LABELS: Record<string, string> = {
  general: 'General', ews: 'EWS', obc: 'OBC', sc: 'SC', st: 'ST', minority: 'Minority',
};

const CONDITION_LABELS: Record<string, string> = {
  pwd_40_plus: 'Disability >= 40% (UDID)',
  orphan_or_covid_ward: 'Orphan / COVID-19 ward',
  martyr_ward: 'Ward of martyred personnel',
  family_crisis: 'Personal / family crisis',
  top_20_percentile_12th: 'Top 20th percentile (Class 12)',
  entrance_rank_merit: 'Merit entrance rank',
};

function formatScalar(field: EligibilityRule['field'], value: unknown): string {
  if (field === 'annualIncomeLakh' && typeof value === 'number') return `₹${value}L/yr`;
  if (field === 'prevMarksPercent' && typeof value === 'number') return `${value}%`;
  if (field === 'year' && typeof value === 'number') return `Year ${value}`;
  if (field === 'state' && typeof value === 'string') return STATE_LABELS[value] ?? value;
  if (field === 'branch' && typeof value === 'string') return BRANCH_LABELS[value] ?? value;
  if (field === 'socialCategory' && typeof value === 'string') return CATEGORY_LABELS[value] ?? value;
  if (field === 'specialConditions' && typeof value === 'string') return CONDITION_LABELS[value] ?? value;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

function formatValue(field: EligibilityRule['field'], value: unknown): string {
  if (value === null || value === undefined) return 'Not provided';
  if (Array.isArray(value)) return value.map((v) => formatScalar(field, v)).join(', ');
  return formatScalar(field, value);
}

function evaluateRule(rule: EligibilityRule, profile: StudentProfile): CriterionEvaluation {
  const rawActual = profile[rule.field];
  const actualDisplay =
    Array.isArray(rawActual) && rawActual.length === 0
      ? 'None selected'
      : formatValue(rule.field, rawActual);

  if (rawActual === null || rawActual === undefined) {
    return {
      rule,
      status: 'unknown',
      actualDisplay: 'Not entered',
      reason: `Provide your ${rule.label.toLowerCase()} to verify this rule.`,
    };
  }

  if (rule.field === 'gender' && rawActual === 'prefer_not') {
    return {
      rule,
      status: 'unknown',
      actualDisplay: 'Not specified',
      reason: `Specify gender if applying to a gender-specific scheme.`,
    };
  }

  let matched = false;
  switch (rule.op) {
    case 'eq': matched = rawActual === rule.value; break;
    case 'neq': matched = rawActual !== rule.value; break;
    case 'lte': matched = typeof rawActual === 'number' && typeof rule.value === 'number' && rawActual <= rule.value; break;
    case 'gte': matched = typeof rawActual === 'number' && typeof rule.value === 'number' && rawActual >= rule.value; break;
    case 'bool_is': matched = typeof rawActual === 'boolean' && rawActual === rule.value; break;
    case 'in': matched = Array.isArray(rule.value) && rule.value.includes(rawActual as string | number); break;
    case 'not_in': matched = Array.isArray(rule.value) && !rule.value.includes(rawActual as string | number); break;
    case 'includes_any':
      matched = Array.isArray(rawActual) && Array.isArray(rule.value) &&
        rule.value.some((expected) => rawActual.includes(expected as never));
      break;
  }

  if (matched) {
    return { rule, status: 'pass', actualDisplay, reason: `Matches: ${actualDisplay}` };
  }
  return {
    rule,
    status: 'fail',
    actualDisplay,
    reason: `Needs ${formatValue(rule.field, rule.value)} (you: ${actualDisplay})`,
  };
}

export function evaluateOpportunity(
  opportunity: Opportunity,
  profile: StudentProfile,
  ownedDocs: Set<DocumentId> = new Set(),
): EligibilityResult {
  const evaluations = opportunity.rules.map((rule) => evaluateRule(rule, profile));
  const passed = evaluations.filter((e) => e.status === 'pass');
  const failed = evaluations.filter((e) => e.status === 'fail');
  const unknown = evaluations.filter((e) => e.status === 'unknown');

  const hardFailures = failed.filter((e) => e.rule.hard !== false);
  const softFailures = failed.filter((e) => e.rule.hard === false);

  let status: EligibilityStatus;
  if (opportunity.rules.length === 0) {
    status = 'eligible';
  } else if (failed.length === 0 && unknown.length === 0) {
    status = 'eligible';
  } else if (hardFailures.length === 0 && softFailures.length <= 1 && (softFailures.length + unknown.length) <= 2) {
    status = 'almost';
  } else if (failed.length === 1 && !failed[0].rule.hard) {
    status = 'almost';
  } else if (failed.length === 0 && unknown.length >= 1) {
    status = 'almost';
  } else {
    status = 'not_eligible';
  }

  const totalRules = Math.max(1, evaluations.length);
  const weightedPass = passed.length + unknown.length * 0.45;
  const matchScore = Math.round(Math.min(100, (weightedPass / totalRules) * 100));
  const missingDocuments = opportunity.requiredDocuments.filter((docId) => !ownedDocs.has(docId));
  const comparableAnnualInr = getComparableAnnualInr(opportunity.value);

  return {
    opportunity, status, passed, failed, unknown, matchScore, missingDocuments, comparableAnnualInr,
  };
}

export function evaluateAllOpportunities(
  opportunities: Opportunity[],
  profile: StudentProfile,
  ownedDocs: Set<DocumentId> = new Set(),
): EligibilityResult[] {
  return opportunities.map((opp) => evaluateOpportunity(opp, profile, ownedDocs));
}

export function formatRuleExpression(rule: EligibilityRule): string {
  const rhs = Array.isArray(rule.value)
    ? `[${rule.value.map((v) => (typeof v === 'string' ? `"${v}"` : v)).join(', ')}]`
    : typeof rule.value === 'string'
      ? `"${rule.value}"`
      : String(rule.value);
  return `${rule.field} ${rule.op} ${rhs}`;
}
