import type {
  DocumentDef,
  DocumentId,
  DocumentOptimizationPlan,
  DocumentPlanStep,
  EligibilityResult,
} from '../types/domain.js';

export function buildDocumentPlan(
  results: EligibilityResult[],
  ownedDocsInput: Set<DocumentId>,
  catalog: Record<DocumentId, DocumentDef>,
  options: { includeAlmost?: boolean } = {},
): DocumentOptimizationPlan {
  const targetResults = results.filter((r) =>
    options.includeAlmost ? r.status !== 'not_eligible' : r.status === 'eligible',
  );

  const owned = new Set<DocumentId>(ownedDocsInput);
  const unlocked = new Set<string>();
  let alreadyUnlockedCashInr = 0;
  let alreadyUnlockedPerkUsd = 0;
  let alreadyUnlockedValueInr = 0;

  for (const r of targetResults) {
    const missing = r.opportunity.requiredDocuments.filter((d) => !owned.has(d));
    if (missing.length === 0) {
      unlocked.add(r.opportunity.id);
      alreadyUnlockedCashInr += r.opportunity.value.annualCashInr;
      alreadyUnlockedPerkUsd += r.opportunity.value.estimatedPerkUsd;
      alreadyUnlockedValueInr += r.comparableAnnualInr;
    }
  }

  const totalTargetValueInr = targetResults.reduce((acc, r) => acc + r.comparableAnnualInr, 0);
  const steps: DocumentPlanStep[] = [];
  let cumulativeUnlockedCount = unlocked.size;
  let cumulativeValueInr = alreadyUnlockedValueInr;
  const maxIterations = Object.keys(catalog).length;

  for (let i = 0; i < maxIterations; i++) {
    const remaining = targetResults.filter((r) => !unlocked.has(r.opportunity.id));
    if (remaining.length === 0) break;

    const candidateDocs = new Set<DocumentId>();
    for (const r of remaining) {
      for (const docId of r.opportunity.requiredDocuments) {
        if (!owned.has(docId) && catalog[docId]) candidateDocs.add(docId);
      }
    }
    if (candidateDocs.size === 0) break;

    let bestChoice: {
      docId: DocumentId;
      newlyUnlocked: EligibilityResult[];
      partiallyHelps: EligibilityResult[];
      marginalValueInr: number;
      marginalCashInr: number;
      marginalPerkUsd: number;
      score: number;
    } | null = null;

    for (const docId of candidateDocs) {
      const def = catalog[docId];
      const newlyUnlocked: EligibilityResult[] = [];
      const partiallyHelps: EligibilityResult[] = [];
      let marginalValueInr = 0;
      let marginalCashInr = 0;
      let marginalPerkUsd = 0;
      let partialWeightedValue = 0;

      for (const r of remaining) {
        const missingForR = r.opportunity.requiredDocuments.filter((d) => !owned.has(d));
        if (!missingForR.includes(docId)) continue;
        if (missingForR.length === 1) {
          newlyUnlocked.push(r);
          marginalValueInr += r.comparableAnnualInr;
          marginalCashInr += r.opportunity.value.annualCashInr;
          marginalPerkUsd += r.opportunity.value.estimatedPerkUsd;
        } else {
          partiallyHelps.push(r);
          partialWeightedValue += r.comparableAnnualInr / missingForR.length;
        }
      }

      const effortFactor = 0.6 + def.effortScore * 0.25;
      const unlockCountBonus = newlyUnlocked.length * 12000 + partiallyHelps.length * 2500;
      const rawScore = marginalValueInr + partialWeightedValue * 0.55 + unlockCountBonus;
      const score = Math.round(rawScore / effortFactor);

      if (
        !bestChoice ||
        score > bestChoice.score ||
        (score === bestChoice.score && marginalValueInr > bestChoice.marginalValueInr)
      ) {
        bestChoice = {
          docId, newlyUnlocked, partiallyHelps, marginalValueInr, marginalCashInr, marginalPerkUsd, score,
        };
      }
    }

    if (!bestChoice) break;
    owned.add(bestChoice.docId);
    for (const item of bestChoice.newlyUnlocked) unlocked.add(item.opportunity.id);
    cumulativeUnlockedCount += bestChoice.newlyUnlocked.length;
    cumulativeValueInr += bestChoice.marginalValueInr;

    steps.push({
      step: steps.length + 1,
      documentId: bestChoice.docId,
      document: catalog[bestChoice.docId],
      newlyUnlockedIds: bestChoice.newlyUnlocked.map((x) => x.opportunity.id),
      newlyUnlockedCount: bestChoice.newlyUnlocked.length,
      marginalValueInr: bestChoice.marginalValueInr,
      marginalCashInr: bestChoice.marginalCashInr,
      marginalPerkUsd: bestChoice.marginalPerkUsd,
      partiallyHelpsIds: bestChoice.partiallyHelps.map((x) => x.opportunity.id),
      cumulativeUnlockedCount,
      cumulativeValueInr,
      score: bestChoice.score,
    });
  }

  return {
    alreadyUnlockedIds: Array.from(unlocked).filter((id) =>
      targetResults.some(
        (r) => r.opportunity.id === id && r.opportunity.requiredDocuments.every((d) => ownedDocsInput.has(d)),
      ),
    ),
    alreadyUnlockedValueInr,
    alreadyUnlockedCashInr,
    alreadyUnlockedPerkUsd,
    totalTargetCount: targetResults.length,
    totalTargetValueInr,
    steps,
    unblockableWithoutProfileChangeIds: results.filter((r) => r.status === 'not_eligible').map((r) => r.opportunity.id),
  };
}
