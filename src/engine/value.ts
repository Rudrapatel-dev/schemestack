import type { EligibilityResult, OpportunityValue } from '../types/domain.js';

export const USD_TO_INR_REFERENCE = 85;

export function getComparableAnnualInr(value: OpportunityValue): number {
  if (value.isSubsidyOrLoan) return value.annualCashInr;
  return value.annualCashInr + Math.round(value.estimatedPerkUsd * USD_TO_INR_REFERENCE);
}

export function formatInrCompact(amount: number): string {
  if (amount <= 0) return '₹0';
  if (amount >= 100000) {
    const lakhs = amount / 100000;
    return `₹${lakhs >= 10 ? lakhs.toFixed(0) : lakhs.toFixed(2).replace(/\.?0+$/, '')}L`;
  }
  if (amount >= 1000) {
    return `₹${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}k`;
  }
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatInrFull(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatUsd(amount: number): string {
  return `$${Math.round(amount).toLocaleString('en-US')}`;
}

export interface PortfolioValueSummary {
  eligibleCount: number;
  almostCount: number;
  rawEligibleCashInr: number;
  realisticMaxCashInr: number;
  eligiblePerkUsd: number;
  exclusiveConflicts: Array<{ group: string; count: number; bestTitle: string; bestCashInr: number }>;
}

export function summarizePortfolioValue(results: EligibilityResult[]): PortfolioValueSummary {
  const eligible = results.filter((r) => r.status === 'eligible');
  const almost = results.filter((r) => r.status === 'almost');

  let rawEligibleCashInr = 0;
  let eligiblePerkUsd = 0;
  let realisticMaxCashInr = 0;
  const groupBuckets = new Map<string, EligibilityResult[]>();

  for (const r of eligible) {
    eligiblePerkUsd += r.opportunity.value.estimatedPerkUsd;
    if (!r.opportunity.value.isSubsidyOrLoan) rawEligibleCashInr += r.opportunity.value.annualCashInr;

    const group = r.opportunity.exclusiveGroup;
    if (group && r.opportunity.value.annualCashInr > 0 && !r.opportunity.value.isSubsidyOrLoan) {
      const list = groupBuckets.get(group) ?? [];
      list.push(r);
      groupBuckets.set(group, list);
    } else if (!r.opportunity.value.isSubsidyOrLoan) {
      realisticMaxCashInr += r.opportunity.value.annualCashInr;
    }
  }

  const exclusiveConflicts: PortfolioValueSummary['exclusiveConflicts'] = [];
  for (const [group, items] of groupBuckets.entries()) {
    items.sort((a, b) => b.opportunity.value.annualCashInr - a.opportunity.value.annualCashInr);
    const best = items[0];
    realisticMaxCashInr += best.opportunity.value.annualCashInr;
    if (items.length > 1) {
      exclusiveConflicts.push({
        group,
        count: items.length,
        bestTitle: best.opportunity.title,
        bestCashInr: best.opportunity.value.annualCashInr,
      });
    }
  }

  return { eligibleCount: eligible.length, almostCount: almost.length, rawEligibleCashInr, realisticMaxCashInr, eligiblePerkUsd, exclusiveConflicts };
}
