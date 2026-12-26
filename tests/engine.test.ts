import assert from 'node:assert/strict';
import test from 'node:test';
import { DOCUMENTS_CATALOG } from '../src/data/documents.js';
import { OPPORTUNITIES } from '../src/data/opportunities.js';
import { DEMO_PERSONAS } from '../src/data/personas.js';
import verificationJson from '../src/data/verification.json' with { type: 'json' };
import { evaluateAllOpportunities, evaluateOpportunity } from '../src/engine/eligibility.js';
import { computeEligibleBreakdown, getVisibleResults } from '../src/engine/filter.js';
import { generateIcsCalendar } from '../src/engine/ics.js';
import { buildDocumentPlan } from '../src/engine/optimizer.js';
import { draftToOpportunity, parseCircularText } from '../src/engine/parser.js';
import { formatSummaryAsText, summarizeUploadedDocument } from '../src/engine/summarizer.js';
import { summarizePortfolioValue } from '../src/engine/value.js';
import type { DocumentId } from '../src/types/domain.js';

test('catalog integrity: unique IDs, valid HTTPS URLs, known documents', () => {
  const seen = new Set<string>();
  for (const opp of OPPORTUNITIES) {
    assert.ok(!seen.has(opp.id), `Duplicate opportunity id: ${opp.id}`);
    seen.add(opp.id);
    assert.match(opp.officialUrl, /^https:\/\//, `Non-HTTPS URL on ${opp.id}`);
    for (const docId of opp.requiredDocuments) {
      assert.ok(DOCUMENTS_CATALOG[docId], `Unknown documentId "${docId}" on ${opp.id}`);
    }
  }
});

test('eligibility engine: Ananya qualifies for Pragati & GitHub Pack', () => {
  const ananya = DEMO_PERSONAS[0];
  const byId = new Map(evaluateAllOpportunities(OPPORTUNITIES, ananya.profile, new Set(ananya.ownedDocs)).map((r) => [r.opportunity.id, r]));
  assert.equal(byId.get('aicte-pragati')?.status, 'eligible');
  assert.equal(byId.get('github-student-pack')?.status, 'eligible');
  assert.equal(byId.get('reliance-ug')?.status, 'eligible');
  assert.equal(byId.get('siemens-ffe')?.status, 'eligible');
  assert.equal(byId.get('ishan-uday-ner')?.status, 'not_eligible');
  assert.equal(byId.get('karnataka-ssp')?.status, 'not_eligible');
});

test('eligibility engine: missing income marks opportunity as almost rather than hard fail', () => {
  const base = { ...DEMO_PERSONAS[0].profile, annualIncomeLakh: null };
  const res = evaluateOpportunity(OPPORTUNITIES.find((o) => o.id === 'aicte-pragati')!, base);
  assert.equal(res.status, 'almost');
  assert.equal(res.unknown.length, 1);
  assert.equal(res.failed.length, 0);
});

test('value summary: deduplicates mutually exclusive NSP central scholarships', () => {
  const ananya = DEMO_PERSONAS[0];
  const summary = summarizePortfolioValue(evaluateAllOpportunities(OPPORTUNITIES, ananya.profile, new Set(ananya.ownedDocs)));
  assert.ok(summary.exclusiveConflicts.length >= 1);
  assert.ok(summary.realisticMaxCashInr < summary.rawEligibleCashInr);
});

test('document optimizer: covers all targets and returns zero steps when complete', () => {
  const ananya = DEMO_PERSONAS[0];
  const results = evaluateAllOpportunities(OPPORTUNITIES, ananya.profile, new Set(ananya.ownedDocs));
  const plan = buildDocumentPlan(results, new Set(ananya.ownedDocs), DOCUMENTS_CATALOG);
  assert.ok(plan.steps.length > 0);
  assert.equal(plan.steps[plan.steps.length - 1].cumulativeUnlockedCount, plan.totalTargetCount);
  const complete = buildDocumentPlan(results, new Set(Object.keys(DOCUMENTS_CATALOG) as DocumentId[]), DOCUMENTS_CATALOG);
  assert.equal(complete.steps.length, 0);
});

test('ics generator: exports RFC 5545 calendar with VALARM reminders', () => {
  const ics = generateIcsCalendar([OPPORTUNITIES.find((o) => o.id === 'aicte-pragati')!, OPPORTUNITIES.find((o) => o.id === 'github-student-pack')!], new Date('2026-12-26T10:00:00Z'));
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.equal((ics.match(/BEGIN:VEVENT/g) ?? []).length, 1);
  assert.ok(ics.includes('TRIGGER:-P7D') && ics.includes('TRIGGER:-P2D'));
});

test('verification snapshot contains only valid opportunity IDs', () => {
  const validIds = new Set(OPPORTUNITIES.map((o) => o.id));
  for (const key of Object.keys((verificationJson as { records: Record<string, unknown> }).records ?? {})) {
    assert.ok(validIds.has(key), `Invalid ID in verification.json: ${key}`);
  }
});

test('circular parser extracts rules, amount, deadline, and evaluates live', () => {
  const draft = parseCircularText(`State Technical Merit Scholarship 2027
Open exclusively to girl students domiciled in Maharashtra pursuing first-year B.Tech in an AICTE-approved institution.
Annual family income shall not exceed ₹4.5 lakh.
Minimum 75% marks in Class 12.
Scholarship grant of ₹40,000 per annum.
Required: Bonafide certificate, fee receipt.
Last date: 28 February 2027.`);
  assert.equal(draft.detectedCashInr, 40000);
  assert.equal(draft.detectedDeadlineIso, '2027-02-28');
  const opp = draftToOpportunity(draft, 'https://scholarships.gov.in');
  assert.equal(evaluateOpportunity(opp, DEMO_PERSONAS[0].profile).status, 'eligible');
  assert.equal(evaluateOpportunity(opp, DEMO_PERSONAS[1].profile).status, 'not_eligible');
});

test('filter parity: tab counts always equal rendered card count across every persona, category, tab, and search', () => {
  const categories = ['all', 'scholarship_govt', 'govt_scheme', 'scholarship_private', 'student_perk'] as const;
  const tabs = ['eligible', 'almost', 'saved', 'all'] as const;
  const searches = ['', 'aicte', 'azure', 'nonexistent-xyz'];
  const savedIds = new Set(['aicte-pragati', 'github-student-pack']);

  for (const persona of DEMO_PERSONAS) {
    const allResults = evaluateAllOpportunities(OPPORTUNITIES, persona.profile, new Set(persona.ownedDocs));
    const summary = summarizePortfolioValue(allResults);
    const breakdown = computeEligibleBreakdown(allResults);
    const breakdownSum =
      breakdown.scholarship_govt +
      breakdown.govt_scheme +
      breakdown.scholarship_private +
      breakdown.student_perk;

    assert.equal(
      breakdownSum,
      summary.eligibleCount,
      `Breakdown sum mismatch for ${persona.id}`,
    );

    for (const categoryFilter of categories) {
      for (const searchQuery of searches) {
        for (const matchFilter of tabs) {
          const { tabCounts, visibleResults } = getVisibleResults(allResults, {
            matchFilter,
            categoryFilter,
            searchQuery,
            sortBy: 'value',
            savedIds,
          });

          assert.equal(
            visibleResults.length,
            tabCounts[matchFilter],
            `Count mismatch for ${persona.id} cat=${categoryFilter} q="${searchQuery}" tab=${matchFilter}`,
          );
        }
      }
    }
  }
});

test('document summarizer extracts only application-essential facts, URLs, docs, and warnings', () => {
  const sample = `AICTE Pragati Scholarship Notice 2026-27
Page 1 of 4
Open exclusively to girl students admitted to first-year B.Tech in an AICTE-approved institution.
Annual family income shall not exceed ₹8 lakh.
Scholarship grant of ₹50,000 per annum via Direct Benefit Transfer (DBT).
Required documents: Income certificate, bonafide certificate, Class 12 marksheet, and Aadhaar-seeded bank passbook.
Apply online at https://scholarships.gov.in before 31 January 2027.
Applicants must not be receiving any other Central or State scholarship concurrently.`;

  const summary = summarizeUploadedDocument(sample, 'notice.pdf', 4);
  assert.equal(summary.amountLabel, '₹50,000');
  assert.equal(summary.deadlineLabel, '2027-01-31');
  assert.ok(summary.portalUrls.includes('https://scholarships.gov.in'));
  assert.ok(summary.requiredDocuments.includes('income_cert'));
  assert.ok(summary.requiredDocuments.includes('bonafide'));
  assert.ok(summary.requiredDocuments.includes('aadhaar_bank'));
  assert.ok(summary.actionSteps.some((s) => /apply online/i.test(s)));
  assert.ok(summary.importantWarnings.some((w) => /concurrently|other/i.test(w)));
  assert.ok(!summary.eligibilityPoints.some((p) => /^page 1 of 4$/i.test(p)));
  assert.ok(formatSummaryAsText(summary).includes('₹50,000'));
});
