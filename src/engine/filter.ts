import type { EligibilityResult, OpportunityCategory } from '../types/domain.js';

export type MatchFilter = 'eligible' | 'almost' | 'all' | 'saved';
export type SortMode = 'value' | 'deadline' | 'docs';

export interface MatchCounts {
  eligible: number;
  almost: number;
  saved: number;
  all: number;
}

export interface CategoryBreakdown {
  scholarship_govt: number;
  govt_scheme: number;
  scholarship_private: number;
  student_perk: number;
}

export interface FilterState {
  matchFilter: MatchFilter;
  categoryFilter: 'all' | OpportunityCategory;
  searchQuery: string;
  sortBy: SortMode;
  savedIds: Set<string>;
}

/**
 * Applies category + search filters first so every tab badge count matches
 * the exact number of cards rendered when that tab is selected.
 */
export function filterByCategoryAndSearch(
  results: EligibilityResult[],
  categoryFilter: 'all' | OpportunityCategory,
  searchQuery: string,
): EligibilityResult[] {
  const q = searchQuery.trim().toLowerCase();
  return results.filter((r) => {
    if (categoryFilter !== 'all' && r.opportunity.category !== categoryFilter) return false;
    if (q) {
      const hay = [
        r.opportunity.title,
        r.opportunity.provider,
        r.opportunity.regionTag,
        r.opportunity.summary,
        ...r.opportunity.tags,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function computeTabCounts(
  baseResults: EligibilityResult[],
  savedIds: Set<string>,
): MatchCounts {
  let eligible = 0;
  let almost = 0;
  let saved = 0;
  for (const r of baseResults) {
    if (r.status === 'eligible') eligible++;
    if (r.status === 'almost') almost++;
    if (savedIds.has(r.opportunity.id)) saved++;
  }
  return { eligible, almost, saved, all: baseResults.length };
}

export function computeEligibleBreakdown(results: EligibilityResult[]): CategoryBreakdown {
  const breakdown: CategoryBreakdown = {
    scholarship_govt: 0,
    govt_scheme: 0,
    scholarship_private: 0,
    student_perk: 0,
  };
  for (const r of results) {
    if (r.status === 'eligible') {
      breakdown[r.opportunity.category]++;
    }
  }
  return breakdown;
}

export function getVisibleResults(
  allResults: EligibilityResult[],
  filter: FilterState,
): {
  baseResults: EligibilityResult[];
  tabCounts: MatchCounts;
  visibleResults: EligibilityResult[];
} {
  const baseResults = filterByCategoryAndSearch(
    allResults,
    filter.categoryFilter,
    filter.searchQuery,
  );
  const tabCounts = computeTabCounts(baseResults, filter.savedIds);

  const tabFiltered = baseResults.filter((r) => {
    if (filter.matchFilter === 'eligible') return r.status === 'eligible';
    if (filter.matchFilter === 'almost') return r.status === 'almost';
    if (filter.matchFilter === 'saved') return filter.savedIds.has(r.opportunity.id);
    return true;
  });

  const visibleResults = [...tabFiltered].sort((a, b) => {
    if (filter.sortBy === 'docs') {
      return (
        a.missingDocuments.length - b.missingDocuments.length ||
        b.comparableAnnualInr - a.comparableAnnualInr
      );
    }
    if (filter.sortBy === 'deadline') {
      return (a.opportunity.deadline.nextDate ?? '9999-12-31').localeCompare(
        b.opportunity.deadline.nextDate ?? '9999-12-31',
      );
    }
    return b.comparableAnnualInr - a.comparableAnnualInr;
  });

  return { baseResults, tabCounts, visibleResults };
}
