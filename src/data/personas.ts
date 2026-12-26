import type { DocumentId, StudentProfile } from '../types/domain.js';

export interface ProfilePreset {
  id: string;
  name: string;
  subtitle: string;
  profile: StudentProfile;
  ownedDocs: DocumentId[];
}

export const PROFILE_PRESETS: ProfilePreset[] = [
  {
    id: 'mh_1st_female_cs',
    name: 'MH • 1st Yr • B.Tech CS (F)',
    subtitle: 'Female, private AICTE college, ₹3.2L income, 86% in 12th',
    profile: {
      label: 'MH • 1st Yr CS',
      state: 'MH', degree: 'ug', branch: 'cse_it', year: 1,
      collegeType: 'private', aicteApproved: true, hasEduEmail: true, annualIncomeLakh: 3.2,
      prevMarksPercent: 86, gender: 'female', socialCategory: 'general',
      specialConditions: ['top_20_percentile_12th', 'entrance_rank_merit'],
      hasAdmissionViaEntrance: true, enrolledTopInstitution: false, isFirstTwoGirlsInFamily: true,
    },
    ownedDocs: ['college_id', 'edu_email', 'marksheets_12th'],
  },
  {
    id: 'ka_3rd_obc_ece',
    name: 'KA • 3rd Yr • B.E. ECE (OBC)',
    subtitle: 'OBC, govt college, ₹1.8L income, 74% marks',
    profile: {
      label: 'KA • 3rd Yr ECE',
      state: 'KA', degree: 'ug', branch: 'ece_ee', year: 3,
      collegeType: 'govt', aicteApproved: true, hasEduEmail: false, annualIncomeLakh: 1.8,
      prevMarksPercent: 74, gender: 'male', socialCategory: 'obc', specialConditions: [],
      hasAdmissionViaEntrance: true, enrolledTopInstitution: true,
    },
    ownedDocs: ['college_id', 'aadhaar_bank', 'domicile_cert'],
  },
  {
    id: 'wb_2nd_mech',
    name: 'WB • 2nd Yr • B.Tech Mech',
    subtitle: 'General, govt college, ₹2.2L income, 79% marks',
    profile: {
      label: 'WB • 2nd Yr Mech',
      state: 'WB', degree: 'ug', branch: 'mech_civil', year: 2,
      collegeType: 'govt', aicteApproved: true, hasEduEmail: true, annualIncomeLakh: 2.2,
      prevMarksPercent: 79, gender: 'male', socialCategory: 'general', specialConditions: [],
      hasAdmissionViaEntrance: true, enrolledTopInstitution: false,
    },
    ownedDocs: ['college_id', 'edu_email', 'github_account', 'prev_sem_marksheet'],
  },
  {
    id: 'ner_1st_st_cs',
    name: 'NER • 1st Yr • B.Tech CS (ST)',
    subtitle: 'North-East domicile, ST, top institute, ₹3.8L income',
    profile: {
      label: 'NER • 1st Yr CS',
      state: 'NER', degree: 'ug', branch: 'cse_it', year: 1,
      collegeType: 'govt', aicteApproved: true, hasEduEmail: true, annualIncomeLakh: 3.8,
      prevMarksPercent: 81, gender: 'female', socialCategory: 'st',
      specialConditions: ['top_20_percentile_12th'],
      hasAdmissionViaEntrance: true, enrolledTopInstitution: true, isFirstTwoGirlsInFamily: true,
    },
    ownedDocs: ['college_id', 'edu_email'],
  },
];

// Backwards-compatible alias for unit tests and imports
export const DEMO_PERSONAS = PROFILE_PRESETS;
