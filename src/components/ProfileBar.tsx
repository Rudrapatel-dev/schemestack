import { useState } from 'react';
import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import { PROFILE_PRESETS } from '../data/personas.js';
import type { BranchGroup, CollegeType, DegreeLevel, DocumentId, Gender, IndianState, SocialCategory, SpecialCondition, StudentProfile } from '../types/domain.js';

interface ProfileBarProps {
  profile: StudentProfile;
  activePersonaId: string | null;
  onChange: (next: StudentProfile) => void;
  onSelectPersona: (id: string, profile: StudentProfile, docs: DocumentId[]) => void;
}

const STATE_OPTIONS: Array<{ value: Exclude<IndianState, 'ALL'>; label: string }> = [
  { value: 'MH', label: 'Maharashtra' }, { value: 'KA', label: 'Karnataka' },
  { value: 'WB', label: 'West Bengal' }, { value: 'UP', label: 'Uttar Pradesh' },
  { value: 'TN', label: 'Tamil Nadu' }, { value: 'DL', label: 'Delhi' },
  { value: 'GJ', label: 'Gujarat' }, { value: 'RJ', label: 'Rajasthan' },
  { value: 'TS', label: 'Telangana' }, { value: 'AP', label: 'Andhra Pradesh' },
  { value: 'KL', label: 'Kerala' }, { value: 'MP', label: 'Madhya Pradesh' },
  { value: 'BR', label: 'Bihar' }, { value: 'NER', label: 'North-Eastern Region' },
  { value: 'OTHER', label: 'Other State / UT' },
];

const SPECIAL_OPTIONS: Array<{ id: SpecialCondition; label: string }> = [
  { id: 'top_20_percentile_12th', label: 'Top 20th %ile in Class 12' },
  { id: 'pwd_40_plus', label: 'Disability ≥40% (UDID)' },
  { id: 'orphan_or_covid_ward', label: 'Orphan / COVID-19 ward' },
  { id: 'martyr_ward', label: 'Ward of martyred personnel' },
  { id: 'family_crisis', label: 'Family/medical crisis' },
];

export function ProfileBar({ profile, activePersonaId, onChange, onSelectPersona }: ProfileBarProps) {
  const [expanded, setExpanded] = useState(false);
  const toggleCondition = (cond: SpecialCondition) => {
    const exists = profile.specialConditions.includes(cond);
    onChange({ ...profile, specialConditions: exists ? profile.specialConditions.filter((c) => c !== cond) : [...profile.specialConditions, cond] });
  };

  return (
    <section className="panel profile-panel" aria-label="Student profile">
      <div className="persona-row">
        <span className="persona-label">Quick Presets:</span>
        {PROFILE_PRESETS.map((p) => (
          <button key={p.id} type="button" className={`persona-chip ${activePersonaId === p.id ? 'active' : ''}`} onClick={() => onSelectPersona(p.id, p.profile, p.ownedDocs)} title={p.subtitle}>{p.name}</button>
        ))}
        <button
          type="button"
          className="persona-chip"
          onClick={() =>
            onChange({
              state: 'OTHER',
              degree: 'ug',
              branch: 'cse_it',
              year: 1,
              collegeType: 'private',
              aicteApproved: true,
              hasEduEmail: false,
              annualIncomeLakh: null,
              prevMarksPercent: null,
              gender: 'prefer_not',
              socialCategory: 'general',
              specialConditions: [],
              hasAdmissionViaEntrance: false,
              enrolledTopInstitution: false,
            })
          }
          title="Clear example fields and enter your own details"
        >
          Clear &amp; enter mine
        </button>
      </div>
      <div className="profile-grid">
        <div className="field">
          <label htmlFor="prof-state">Home / Domicile State</label>
          <select id="prof-state" value={profile.state} onChange={(e) => onChange({ ...profile, state: e.target.value as Exclude<IndianState, 'ALL'> })}>
            {STATE_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="prof-degree">Degree &amp; Year</label>
          <div style={{ display: 'flex', gap: 6 }}>
            <select id="prof-degree" value={profile.degree} onChange={(e) => onChange({ ...profile, degree: e.target.value as DegreeLevel })} style={{ flex: 1, minWidth: 0 }}>
              <option value="ug">UG / B.Tech</option><option value="diploma">Diploma</option><option value="pg">PG / M.Tech</option>
            </select>
            <select aria-label="Year of study" value={profile.year} onChange={(e) => onChange({ ...profile, year: Number(e.target.value) as 1 | 2 | 3 | 4 })} style={{ width: 64 }}>
              <option value={1}>Y1</option><option value={2}>Y2</option><option value={3}>Y3</option><option value={4}>Y4</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="prof-branch">Branch / Stream</label>
          <select id="prof-branch" value={profile.branch} onChange={(e) => onChange({ ...profile, branch: e.target.value as BranchGroup })}>
            <option value="cse_it">CS / IT / Software</option><option value="ece_ee">ECE / Electrical</option><option value="mech_civil">Mech / Civil</option><option value="other_eng">Other Engineering</option><option value="non_eng">Non-Engineering</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="prof-income">Family Income (₹ Lakh/yr)</label>
          <input id="prof-income" type="number" min={0} max={100} step={0.1} placeholder="e.g. 3.5" value={profile.annualIncomeLakh ?? ''} onChange={(e) => onChange({ ...profile, annualIncomeLakh: e.target.value === '' ? null : Math.max(0, Number(e.target.value)) })} />
        </div>
        <div className="field">
          <label htmlFor="prof-category">Category</label>
          <select id="prof-category" value={profile.socialCategory} onChange={(e) => onChange({ ...profile, socialCategory: e.target.value as SocialCategory })}>
            <option value="general">General</option><option value="ews">General-EWS</option><option value="obc">OBC</option><option value="sc">SC</option><option value="st">ST</option><option value="minority">Minority</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="prof-gender">Gender</label>
          <select id="prof-gender" value={profile.gender} onChange={(e) => onChange({ ...profile, gender: e.target.value as Gender })}>
            <option value="female">Female</option><option value="male">Male</option><option value="other">Other</option><option value="prefer_not">Prefer not to say</option>
          </select>
        </div>
      </div>
      <div className="profile-toggle-row">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <label className={`check-pill ${profile.hasEduEmail ? 'checked' : ''}`}><input type="checkbox" checked={profile.hasEduEmail} onChange={(e) => onChange({ ...profile, hasEduEmail: e.target.checked })} />Have .edu / .ac.in email</label>
          <label className={`check-pill ${profile.aicteApproved ? 'checked' : ''}`}><input type="checkbox" checked={profile.aicteApproved} onChange={(e) => onChange({ ...profile, aicteApproved: e.target.checked })} />AICTE-approved college</label>
          <label className={`check-pill ${profile.enrolledTopInstitution ? 'checked' : ''}`}><input type="checkbox" checked={profile.enrolledTopInstitution} onChange={(e) => onChange({ ...profile, enrolledTopInstitution: e.target.checked })} />Top QHEI / IIT / NIT / NIRF</label>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setExpanded((v) => !v)}>
          <SlidersHorizontal size={14} />{expanded ? 'Hide advanced rules' : 'Marks & special conditions'}{expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>
      {expanded && (
        <div className="checkbox-pills">
          <div className="field" style={{ width: 145 }}>
            <label htmlFor="prof-marks">Prev Exam Marks (%)</label>
            <input id="prof-marks" type="number" min={0} max={100} placeholder="e.g. 82" value={profile.prevMarksPercent ?? ''} onChange={(e) => onChange({ ...profile, prevMarksPercent: e.target.value === '' ? null : Math.min(100, Math.max(0, Number(e.target.value))) })} />
          </div>
          <div className="field" style={{ width: 155 }}>
            <label htmlFor="prof-coltype">College Type</label>
            <select id="prof-coltype" value={profile.collegeType} onChange={(e) => onChange({ ...profile, collegeType: e.target.value as CollegeType })}>
              <option value="govt">Government</option><option value="aided">Govt-Aided</option><option value="private">Private</option>
            </select>
          </div>
          <label className={`check-pill ${profile.hasAdmissionViaEntrance ? 'checked' : ''}`} style={{ alignSelf: 'flex-end', height: 36 }}>
            <input type="checkbox" checked={profile.hasAdmissionViaEntrance} onChange={(e) => onChange({ ...profile, hasAdmissionViaEntrance: e.target.checked })} />Admitted via entrance counseling
          </label>
          <div style={{ width: '100%', display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
            {SPECIAL_OPTIONS.map((opt) => (
              <label key={opt.id} className={`check-pill ${profile.specialConditions.includes(opt.id) ? 'checked' : ''}`}>
                <input type="checkbox" checked={profile.specialConditions.includes(opt.id)} onChange={() => toggleCondition(opt.id)} />{opt.label}
              </label>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
