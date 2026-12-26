import type { DocumentDef, DocumentId } from '../types/domain.js';

export const DOCUMENTS_CATALOG: Record<DocumentId, DocumentDef> = {
  college_id: {
    id: 'college_id', name: 'Valid College ID Card', shortName: 'College ID', category: 'academic',
    whereToGet: 'Issued by your college administration / student section', turnaroundDays: 0, effortScore: 1,
    validityNote: 'Current academic year visible with photo & enrollment number',
    tip: 'Keep a clear front-and-back PDF/JPG under 500 KB ready on phone and Drive.',
  },
  edu_email: {
    id: 'edu_email', name: 'Institutional Email (.edu / .ac.in)', shortName: 'College Email', category: 'digital',
    whereToGet: 'College IT cell / admission welcome kit', turnaroundDays: 1, effortScore: 1,
    validityNote: 'Active institutional inbox that can receive verification OTPs',
    tip: 'Single biggest shortcut for global software perks — instantly unlocks Figma, Notion, JetBrains, and Azure.',
  },
  github_account: {
    id: 'github_account', name: 'GitHub Account (with 2FA enabled)', shortName: 'GitHub Account', category: 'digital',
    whereToGet: 'github.com (free)', turnaroundDays: 0, effortScore: 1,
    validityNote: 'Add your college email as a secondary email & complete billing profile name',
    tip: 'Enable location access during GitHub Student Pack verification to avoid auto-rejection.',
  },
  bonafide: {
    id: 'bonafide', name: 'Bonafide / Current Enrollment Certificate', shortName: 'Bonafide Cert', category: 'academic',
    whereToGet: 'College registrar / student portal (signed & stamped)', turnaroundDays: 2, effortScore: 2,
    validityNote: 'Usually must be dated within the current semester/academic year',
    tip: 'Request 1 physical original plus a high-DPI scan; reuse it across NSP, state portals, and CSR scholarships.',
  },
  fee_receipt: {
    id: 'fee_receipt', name: 'Current-Year Tuition Fee Receipt', shortName: 'Fee Receipt', category: 'financial',
    whereToGet: 'College accounts section / ERP portal', turnaroundDays: 0, effortScore: 1,
    validityNote: 'Must show tuition/hostel fee breakdown and student roll number',
    tip: 'Most CSR scholarships (Reliance, HDFC, FFE) require itemized fee structure alongside the receipt.',
  },
  admission_letter: {
    id: 'admission_letter', name: 'Allotment / Admission Confirmation Letter', shortName: 'Admission Letter', category: 'academic',
    whereToGet: 'Counseling portal (JoSAA / CSAB / State CET) or college office', turnaroundDays: 0, effortScore: 1,
    validityNote: 'Shows entrance rank/quota & branch allotment',
    tip: 'Required especially by 1st-year scholarships (AICTE, FFE/Siemens) to verify merit seat.',
  },
  marksheets_12th: {
    id: 'marksheets_12th', name: 'Class 10 & Class 12 Marksheets', shortName: '10th/12th Marks', category: 'academic',
    whereToGet: 'DigiLocker or original board certificates (CBSE / ICSE / State)', turnaroundDays: 0, effortScore: 1,
    validityNote: 'DigiLocker verified PDFs are accepted on NSP and most state portals',
    tip: 'Check exact name spelling against Aadhaar before uploading to avoid DBT rejection.',
  },
  prev_sem_marksheet: {
    id: 'prev_sem_marksheet', name: 'Previous Year / Semester Marksheet', shortName: 'Prev Marksheet', category: 'academic',
    whereToGet: 'University exam portal / DigiLocker Academic Bank of Credits', turnaroundDays: 1, effortScore: 2,
    validityNote: 'Needed for renewals and 2nd–4th year scholarship eligibility checks',
    tip: 'Download the consolidated grade sheet PDF rather than phone screenshots.',
  },
  aadhaar_bank: {
    id: 'aadhaar_bank', name: 'Aadhaar-Seeded Bank Account (DBT Enabled)', shortName: 'Aadhaar + DBT Bank', category: 'identity',
    whereToGet: 'Your bank branch / NPCI Mapper + Aadhaar (One-Time Registration)', turnaroundDays: 3, effortScore: 3,
    validityNote: 'Must be an active NPCI-mapped student account (not a joint parent account)',
    tip: 'Aadhaar-bank seeding failure is the #1 reason government scholarships stall after approval.',
  },
  income_cert: {
    id: 'income_cert', name: 'Family Annual Income Certificate', shortName: 'Income Cert', category: 'financial',
    whereToGet: 'State e-District / Tehsildar / Mamlatdar / MeeSeva portal', turnaroundDays: 10, effortScore: 4,
    validityNote: 'Typically valid for 1 financial year (April–March); check state rules',
    tip: 'Single highest-leverage government document — unlocks almost every central, state, and CSR cash scheme.',
  },
  domicile_cert: {
    id: 'domicile_cert', name: 'State Domicile / Residence Certificate', shortName: 'Domicile Cert', category: 'identity',
    whereToGet: 'State e-District / Tehsildar / Sub-Divisional Officer', turnaroundDays: 10, effortScore: 4,
    validityNote: 'Usually lifetime valid once issued in your home state',
    tip: 'Essential for state DBT portals (MahaDBT, Karnataka SSP, WB SVMCM, UP Scholarship, Ishan Uday).',
  },
  category_cert: {
    id: 'category_cert', name: 'Caste / Community Certificate (SC/ST/OBC/Minority)', shortName: 'Category Cert', category: 'identity',
    whereToGet: 'State Revenue Office / e-District (keep Central format handy)', turnaroundDays: 12, effortScore: 4,
    validityNote: 'OBC-NCL certificates generally need yearly renewal; SC/ST are permanent',
    tip: 'Many central schemes require the Central-format OBC-NCL certificate, not just the state format.',
  },
  ews_cert: {
    id: 'ews_cert', name: 'EWS Income & Asset Certificate', shortName: 'EWS Cert', category: 'financial',
    whereToGet: 'Tehsildar / District Magistrate via state e-District', turnaroundDays: 12, effortScore: 4,
    validityNote: 'Valid strictly for the issuing financial year',
    tip: 'Often requested alongside income certificate for EWS fee waivers and PSU scholarships.',
  },
  disability_udid: {
    id: 'disability_udid', name: 'UDID Card / Disability Certificate (≥40%)', shortName: 'UDID Card', category: 'identity',
    whereToGet: 'swavlambancard.gov.in / District Medical Board', turnaroundDays: 14, effortScore: 5,
    validityNote: 'Must show ≥40% benchmark disability issued by competent medical authority',
    tip: 'Unlocks AICTE Saksham (₹50k/yr) and automatic NPTEL proctored exam fee waivers.',
  },
  crisis_proof: {
    id: 'crisis_proof', name: 'Supporting Proof for Crisis / Orphan / Martyr Status', shortName: 'Crisis / Special Proof', category: 'identity',
    whereToGet: 'Relevant authority (death certificate, medical records, defence board)', turnaroundDays: 7, effortScore: 4,
    validityNote: 'Specific to AICTE Swanath or crisis-preference CSR scholarships',
    tip: 'Scan cleanly into one labeled PDF before opening the application form.',
  },
};

export const DOCUMENT_LIST: DocumentDef[] = Object.values(DOCUMENTS_CATALOG);
