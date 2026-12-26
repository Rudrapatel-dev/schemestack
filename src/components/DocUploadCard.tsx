import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Plus,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { DOCUMENTS_CATALOG } from '../data/documents.js';
import { evaluateOpportunity } from '../engine/eligibility.js';
import { draftToOpportunity } from '../engine/parser.js';
import {
  formatSummaryAsText,
  summarizeUploadedDocument,
  type DocumentApplicationSummary,
} from '../engine/summarizer.js';
import type { DocumentId, Opportunity, StudentProfile } from '../types/domain.js';

interface DocUploadCardProps {
  profile: StudentProfile;
  ownedDocs: Set<DocumentId>;
  onToggleDoc: (docId: DocumentId) => void;
  onAddCustom: (opp: Opportunity) => void;
}

const SAMPLE_NOTICE_TEXT = `AICTE Pragati Scholarship Scheme 2026-27 (Official Summary Notice)
Ref No: AICTE/Sch/2026/091  Circular Date: 15 October 2026
Header: Ministry of Education, Government of India — Page 1 of 4

Eligibility Criteria:
Open exclusively to girl students domiciled in Maharashtra or any Indian state admitted to the first-year of a regular Degree or Diploma programme in an AICTE-approved institution.
Combined annual family income from all sources shall not exceed ₹8 lakh.
Applicants must have passed Class 12 with at least 60% marks.

Financial Assistance:
Selected students receive a scholarship grant of ₹50,000 per annum via Direct Benefit Transfer (DBT) for up to 4 years.

Required Documents:
Income certificate, bonafide certificate, Class 12 marksheet, college ID card, admission allotment letter, tuition fee receipt, and Aadhaar-seeded bank passbook.

How to Apply:
Register via One-Time Registration (OTR) on the National Scholarship Portal at https://scholarships.gov.in before the deadline.
Upload clear scanned PDF copies of all mandatory certificates and submit your form for Institute Nodal Officer verification.
Last date to apply: 31 January 2027.

Important Conditions & Warnings:
Maximum two girl children per family are eligible under this scheme.
Applicants must not be receiving any other Central Government, State Government, or AICTE scholarship concurrently.
Aadhaar-bank seeding failure on an inactive or joint account is the top reason DBT payments fail.`;

export function DocUploadCard({
  profile,
  ownedDocs,
  onToggleDoc,
  onAddCustom,
}: DocUploadCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<DocumentApplicationSummary | null>(null);
  const [copied, setCopied] = useState(false);
  const [added, setAdded] = useState(false);

  const liveEval = useMemo(() => {
    if (!summary) return null;
    const url = summary.portalUrls[0] ?? 'https://scholarships.gov.in';
    const opp = draftToOpportunity(summary.parsedDraft, url);
    return evaluateOpportunity(opp, profile, ownedDocs);
  }, [summary, profile, ownedDocs]);

  const handleFile = async (file: File) => {
    setError(null);
    setAdded(false);
    setCopied(false);

    if (file.size > 15 * 1024 * 1024) {
      setError('File is larger than 15 MB. Please upload a smaller PDF or text document.');
      return;
    }

    setLoading(true);
    try {
      // Lazy-load pdfjs-dist only when a user uploads a file so initial page load stays fast
      const { extractTextFromFile } = await import('../engine/documentReader.js');
      const { text, pageCount } = await extractTextFromFile(file);
      const result = summarizeUploadedDocument(text, file.name, pageCount);
      setSummary(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not read that file. Try a text-based .pdf, .txt, .md, or .html document.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSample = () => {
    setError(null);
    setAdded(false);
    setCopied(false);
    setSummary(summarizeUploadedDocument(SAMPLE_NOTICE_TEXT, 'AICTE-Pragati-Sample-Notice.pdf', 4));
  };

  const handleCopy = async () => {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(formatSummaryAsText(summary));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Clipboard permission blocked by browser. You can still select and copy the summary.');
    }
  };

  const handleSaveToTracker = () => {
    if (!summary) return;
    const url = summary.portalUrls[0] ?? 'https://scholarships.gov.in';
    const opp = draftToOpportunity(summary.parsedDraft, url);
    onAddCustom(opp);
    setAdded(true);
  };

  return (
    <section className="panel upload-hero-card" aria-label="Quick document upload and summarizer">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.txt,.md,.html,.htm,.csv,.json,application/pdf,text/plain,text/html"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
          e.target.value = '';
        }}
      />

      {!summary ? (
        <div
          className={`dropzone ${dragging ? 'dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void handleFile(file);
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
        >
          <div className="dropzone-left">
            <div className="dropzone-icon">
              <Upload size={20} />
            </div>
            <div>
              <div className="dropzone-title">
                Drop any scholarship / scheme document to get only what matters
              </div>
              <div className="dropzone-sub">
                Upload a <strong>.pdf</strong>, <strong>.txt</strong>, <strong>.md</strong>, or{' '}
                <strong>.html</strong> notice — instantly extracts eligibility, amount, deadline,
                required docs, how to apply &amp; warnings.{' '}
                <span style={{ color: 'var(--emerald)', fontWeight: 600 }}>
                  100% private (runs in your browser).
                </span>
              </div>
            </div>
          </div>

          <div
            className="dropzone-actions"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={loading}
              onClick={() => inputRef.current?.click()}
            >
              <Upload size={13} />
              {loading ? 'Reading file…' : 'Upload Document'}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={loading}
              onClick={handleSample}
            >
              <Sparkles size={13} />
              Try example notice
            </button>
          </div>
        </div>
      ) : (
        <div className="summary-result">
          <div className="summary-header">
            <div style={{ minWidth: 0 }}>
              <div className="badge-row" style={{ marginBottom: 6 }}>
                <span className="badge badge-indigo">
                  <FileText size={11} />
                  {summary.fileName}
                </span>
                {summary.pageCount && (
                  <span className="badge badge-slate">{summary.pageCount} pages</span>
                )}
                <span className="badge badge-slate">
                  {summary.wordCount} words → ~{summary.estimatedReadMinutesSaved} min saved
                </span>
                {liveEval && (
                  <span
                    className={
                      liveEval.status === 'eligible'
                        ? 'badge badge-emerald'
                        : liveEval.status === 'almost'
                          ? 'badge badge-amber'
                          : 'badge badge-slate'
                    }
                  >
                    {liveEval.status === 'eligible'
                      ? 'Profile match: Eligible'
                      : liveEval.status === 'almost'
                        ? 'Profile match: Almost'
                        : 'Profile match: Not Eligible'}
                  </span>
                )}
              </div>
              <h2 className="opp-title" style={{ fontSize: 17.5 }}>
                {summary.parsedDraft.detectedTitle}
              </h2>
              <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--ink-secondary)' }}>
                {summary.tldr}
              </p>
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', flexShrink: 0 }}>
              <button type="button" className="btn btn-sm" onClick={() => void handleCopy()}>
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? 'Copied!' : 'Copy summary'}
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={added}
                onClick={handleSaveToTracker}
              >
                {added ? <CheckCircle2 size={13} /> : <Plus size={13} />}
                {added ? 'Added to Match' : 'Add to Tracker'}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => inputRef.current?.click()}
              >
                <Upload size={13} />
                New file
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-label="Close summary"
                onClick={() => {
                  setSummary(null);
                  setError(null);
                }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="summary-stats">
            <div className="summary-stat">
              <span>Benefit / Amount</span>
              <strong>{summary.amountLabel}</strong>
            </div>
            <div className="summary-stat">
              <span>Key Deadline</span>
              <strong>{summary.deadlineLabel}</strong>
            </div>
            <div className="summary-stat">
              <span>Required Docs</span>
              <strong>
                {summary.requiredDocuments.length === 0
                  ? 'None detected'
                  : `${summary.requiredDocuments.filter((d) => ownedDocs.has(d)).length}/${summary.requiredDocuments.length} ready in wallet`}
              </strong>
            </div>
            <div className="summary-stat">
              <span>Official Link</span>
              {summary.portalUrls[0] ? (
                <a
                  href={summary.portalUrls[0]}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--accent)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13 }}
                >
                  Open portal <ExternalLink size={12} />
                </a>
              ) : (
                <strong>Not found</strong>
              )}
            </div>
          </div>

          <div className="summary-cols">
            <div className="summary-box">
              <h3>Only What&rsquo;s Needed to Qualify</h3>
              {summary.eligibilityPoints.length > 0 ? (
                <ul>
                  {summary.eligibilityPoints.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              ) : (
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  No clear eligibility sentence detected — check the full document.
                </p>
              )}

              {summary.requiredDocuments.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>
                    Documents Needed (click to mark ready)
                  </div>
                  <div className="badge-row">
                    {summary.requiredDocuments.map((id) => {
                      const have = ownedDocs.has(id);
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onToggleDoc(id)}
                          className={have ? 'badge badge-emerald' : 'badge badge-amber'}
                          style={{ cursor: 'pointer' }}
                        >
                          {have ? '✓ ' : 'Need: '}
                          {DOCUMENTS_CATALOG[id]?.shortName ?? id}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="summary-box">
              <h3>How to Apply (Action Steps Only)</h3>
              {summary.actionSteps.length > 0 ? (
                <ul>
                  {summary.actionSteps.map((st, i) => (
                    <li key={i}>{st}</li>
                  ))}
                </ul>
              ) : (
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  No explicit application step found — check the official link above.
                </p>
              )}

              {summary.importantWarnings.length > 0 && (
                <div className="callout callout-amber" style={{ marginTop: 12, marginBottom: 0, fontSize: 12, padding: '8px 11px' }}>
                  <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <strong>Important fine print:</strong>
                    <ul style={{ margin: '4px 0 0', paddingLeft: 16 }}>
                      {summary.importantWarnings.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="callout callout-amber" style={{ marginTop: 10, marginBottom: 0 }}>
          <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}
    </section>
  );
}
