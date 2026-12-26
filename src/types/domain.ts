export type OpportunityCategory =
  | 'govt_scheme'
  | 'scholarship_govt'
  | 'scholarship_private'
  | 'student_perk';

export type DegreeLevel = 'diploma' | 'ug' | 'pg';

export type BranchGroup =
  | 'cse_it'
  | 'ece_ee'
  | 'mech_civil'
  | 'other_eng'
  | 'non_eng';

export type CollegeType = 'govt' | 'aided' | 'private';

export type Gender = 'female' | 'male' | 'other' | 'prefer_not';

export type SocialCategory = 'general' | 'ews' | 'obc' | 'sc' | 'st' | 'minority';

export type SpecialCondition =
  | 'pwd_40_plus'
  | 'orphan_or_covid_ward'
  | 'martyr_ward'
  | 'family_crisis'
  | 'top_20_percentile_12th'
  | 'entrance_rank_merit';

export type IndianState =
  | 'ALL'
  | 'MH'
  | 'KA'
  | 'WB'
  | 'UP'
  | 'TN'
  | 'DL'
  | 'GJ'
  | 'RJ'
  | 'TS'
  | 'AP'
  | 'KL'
  | 'MP'
  | 'BR'
  | 'NER'
  | 'OTHER';

export type DocumentId =
  | 'college_id'
  | 'edu_email'
  | 'bonafide'
  | 'income_cert'
  | 'domicile_cert'
  | 'marksheets_12th'
  | 'prev_sem_marksheet'
  | 'aadhaar_bank'
  | 'fee_receipt'
  | 'admission_letter'
  | 'category_cert'
  | 'ews_cert'
  | 'disability_udid'
  | 'crisis_proof'
  | 'github_account';

export interface DocumentDef {
  id: DocumentId;
  name: string;
  shortName: string;
  category: 'academic' | 'identity' | 'financial' | 'digital';
  whereToGet: string;
  turnaroundDays: number;
  effortScore: number;
  validityNote: string;
  tip: string;
}

export interface StudentProfile {
  label?: string;
  state: Exclude<IndianState, 'ALL'>;
  degree: DegreeLevel;
  branch: BranchGroup;
  year: 1 | 2 | 3 | 4;
  collegeType: CollegeType;
  aicteApproved: boolean;
  hasEduEmail: boolean;
  annualIncomeLakh: number | null;
  prevMarksPercent: number | null;
  gender: Gender;
  socialCategory: SocialCategory;
  specialConditions: SpecialCondition[];
  hasAdmissionViaEntrance: boolean;
  enrolledTopInstitution: boolean;
  isFirstTwoGirlsInFamily?: boolean;
}

export type RuleField =
  | 'state'
  | 'degree'
  | 'branch'
  | 'year'
  | 'collegeType'
  | 'aicteApproved'
  | 'hasEduEmail'
  | 'annualIncomeLakh'
  | 'prevMarksPercent'
  | 'gender'
  | 'socialCategory'
  | 'specialConditions'
  | 'hasAdmissionViaEntrance'
  | 'enrolledTopInstitution';

export type RuleOp = 'eq' | 'neq' | 'lte' | 'gte' | 'in' | 'not_in' | 'includes_any' | 'bool_is';

export interface EligibilityRule {
  id: string;
  field: RuleField;
  op: RuleOp;
  value: string | number | boolean | Array<string | number>;
  label: string;
  citation: string;
  hard?: boolean;
}

export interface OpportunityValue {
  annualCashInr: number;
  estimatedPerkUsd: number;
  displayLabel: string;
  isSubsidyOrLoan?: boolean;
  durationNote?: string;
}

export type DeadlineCycle = 'fixed' | 'rolling' | 'annual_window';

export interface OpportunityDeadline {
  type: DeadlineCycle;
  nextDate?: string;
  label: string;
  indicativeNote?: string;
}

export interface Opportunity {
  id: string;
  title: string;
  provider: string;
  category: OpportunityCategory;
  regionTag: string;
  summary: string;
  officialUrl: string;
  portalName: string;
  value: OpportunityValue;
  deadline: OpportunityDeadline;
  requiredDocuments: DocumentId[];
  exclusiveGroup?: string;
  exclusiveNote?: string;
  rules: EligibilityRule[];
  applicationSteps: string[];
  tags: string[];
  caveat?: string;
  lastReviewedByHuman: string;
}

export type CriterionStatus = 'pass' | 'fail' | 'unknown';

export interface CriterionEvaluation {
  rule: EligibilityRule;
  status: CriterionStatus;
  actualDisplay: string;
  reason: string;
}

export type EligibilityStatus = 'eligible' | 'almost' | 'not_eligible';

export interface EligibilityResult {
  opportunity: Opportunity;
  status: EligibilityStatus;
  passed: CriterionEvaluation[];
  failed: CriterionEvaluation[];
  unknown: CriterionEvaluation[];
  matchScore: number;
  missingDocuments: DocumentId[];
  comparableAnnualInr: number;
}

export interface DocumentPlanStep {
  step: number;
  documentId: DocumentId;
  document: DocumentDef;
  newlyUnlockedIds: string[];
  newlyUnlockedCount: number;
  marginalValueInr: number;
  marginalCashInr: number;
  marginalPerkUsd: number;
  partiallyHelpsIds: string[];
  cumulativeUnlockedCount: number;
  cumulativeValueInr: number;
  score: number;
}

export interface DocumentOptimizationPlan {
  alreadyUnlockedIds: string[];
  alreadyUnlockedValueInr: number;
  alreadyUnlockedCashInr: number;
  alreadyUnlockedPerkUsd: number;
  totalTargetCount: number;
  totalTargetValueInr: number;
  steps: DocumentPlanStep[];
  unblockableWithoutProfileChangeIds: string[];
}

export type VerificationStatus =
  | 'verified'
  | 'protected'
  | 'changed'
  | 'redirected'
  | 'broken'
  | 'pending';

export interface VerificationRecord {
  opportunityId: string;
  url: string;
  status: VerificationStatus;
  httpCode: number | null;
  finalUrl: string | null;
  latencyMs: number | null;
  contentHash: string | null;
  previousHash: string | null;
  checkedAt: string | null;
  note: string;
}

export interface VerificationSnapshot {
  generatedAt: string | null;
  runner: string;
  records: Record<string, VerificationRecord>;
}
