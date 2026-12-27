'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import { incrementStat } from '@/lib/stats';
import { auth } from '@/lib/firebase';
import { useAcademicProfile, rememberProfile, fillEmpty } from '@/lib/userProfile';
import SavedProfileNotice from '@/components/SavedProfileNotice';
import AIDisclaimer, { DraftNotice } from '@/components/AIDisclaimer';
import { parseAcademicScore } from '@/lib/academicScore';
import { cleanLetterText } from '@/lib/cleanText';
import { checkLetterInputs, formatProblems, problemsToFieldErrors } from '@/lib/inputQuality';
import { FORM_SECTIONS, requiredFor, pickFormFields, type LetterType } from '@/lib/letterFields';
import Link from 'next/link';

type DegreeLevel = "Bachelor's" | "Master's" | 'PhD';

const LETTER_CONFIGS: Record<LetterType, { label: string; icon: string; subtitle: string; idealWords: [number, number] }> = {
  sop: {
    label: 'Statement of Purpose (SOP)',
    icon: '📝',
    subtitle: 'A personal statement for your application, written only from the details you give.',
    idealWords: [600, 750],
  },
  lor_academic: {
    label: 'Academic Recommendation (LOR)',
    icon: '🎓',
    subtitle: 'Formal institutional letter written by a professor, lecturer, or research supervisor.',
    idealWords: [450, 600],
  },
  lor_professional: {
    label: 'Professional Recommendation (LOR)',
    icon: '💼',
    subtitle: 'Corporate letter of recommendation written by a manager, team lead, or director.',
    idealWords: [450, 600],
  },
  motivation_letter: {
    label: 'European Motivation Letter',
    icon: '🇪🇺',
    subtitle: 'Direct, prerequisite-focused motivation letter for German, Dutch, Nordic & EU universities.',
    idealWords: [550, 680],
  },
  visa_letter: {
    label: 'Visa Cover Letter & Study Plan',
    icon: '🛂',
    subtitle: 'A cover letter for your student visa application, built from your real funding and home-country details.',
    idealWords: [550, 700],
  },
};

export default function SopGenerator() {
  // Load the page fonts once
  useEffect(() => {
    const href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Bricolage+Grotesque:wght@500;600;700&display=swap';
    if (document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }, []);

  const [letterType, setLetterType] = useState<LetterType>('sop');
  const [degreeLevel, setDegreeLevel] = useState<DegreeLevel>("Master's");

  const [form, setForm] = useState({
    name: '',
    degree: '',
    cgpa: '',
    university: '',
    field: '',
    goals: '',
    achievements: '',
    experience: '',
    researchInterest: '',
    whyUniversity: '',
    // LOR specific
    recommenderName: '',
    recommenderTitle: '',
    institutionOrCompany: '',
    relationship: '',
    // Visa specific
    destinationCountry: '',
    homeCountry: '',
    fundingSource: '',
    homeCountryTies: '',
  });

  const [result, setResult] = useState('');
  const [generatedTitle, setGeneratedTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [copied, setCopied] = useState(false);
  // Checks returned by the server: figures the AI added by itself, and [placeholders] left to fill in
  const [notSaved, setNotSaved] = useState(false);
  const [warnings, setWarnings] = useState<{ unsupportedNumbers: string[]; placeholders: number; review?: { claims: string[]; tips: string[] } | null } | null>(null);
  // Boxes whose text does not look real or relevant (highlighted in red)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // ── Saved profile: pre-fill once (only fields the user hasn't typed in) ──
  const { profile, displayName } = useAcademicProfile();
  const [fromProfile, setFromProfile] = useState(false);
  const applied = useRef(false);

  useEffect(() => {
    if (!profile || applied.current) return;
    applied.current = true;
    const incoming = {
      name: profile.fullName || displayName,
      degree: profile.currentDegree,
      cgpa: profile.cgpa,
      field: profile.fieldOfInterest,
      experience: profile.workExperience,
      achievements: profile.achievements,
      goals: profile.careerGoals,
      researchInterest: profile.researchInterest,
      destinationCountry: /^any/i.test(profile.preferredCountry ?? '') ? '' : profile.preferredCountry,
      homeCountry: profile.homeCountry,
      fundingSource: profile.fundingSource,
      homeCountryTies: profile.homeCountryTies,
    };
    setForm((f) => fillEmpty(f, incoming));
    if (profile.targetLevel === "Bachelor's" || profile.targetLevel === "Master's" || profile.targetLevel === 'PhD') {
      setDegreeLevel(profile.targetLevel as DegreeLevel);
    }
    if (Object.values(incoming).some(Boolean)) setFromProfile(true);
  }, [profile, displayName]);

  const currentCfg = LETTER_CONFIGS[letterType];

  const wordCount = useMemo(() => {
    if (!result) return 0;
    return result.trim().split(/\s+/).filter(Boolean).length;
  }, [result]);

  const [minW, maxW] = currentCfg.idealWords;
  const wordCountColor =
    wordCount >= minW && wordCount <= maxW
      ? 'text-[#00D6A0]'
      : wordCount > 0
      ? 'text-[#FBBF24]'
      : 'text-[#7488A3]';

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const field = e.target.name;
    setForm({ ...form, [field]: e.target.value });
    setError('');
    // Editing a box clears its red highlight
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  useEffect(() => {
    if (!successMessage) return;
    const t = window.setTimeout(() => setSuccessMessage(''), 5000);
    return () => window.clearTimeout(t);
  }, [successMessage]);

  // The required boxes depend on the document type (see lib/letterFields.ts)
  const isFormValid = () => requiredFor(letterType).every((n) => (form[n] ?? '').trim().length > 0);

  const generateLetter = async () => {
    if (!isFormValid()) {
      setError('Please fill in all mandatory fields marked with an asterisk (*).');
      return;
    }

    if (form.cgpa.trim() && (letterType === 'sop' || letterType === 'motivation_letter' || letterType === 'lor_academic')) {
      const score = parseAcademicScore(form.cgpa);
      if (!score.ok) {
        setError(score.error);
        return;
      }
    }

    // Do not write a letter around text that is not made of real words
    const problems = checkLetterInputs({ ...form } as Record<string, unknown>, letterType);
    if (problems.length) {
      setFieldErrors(problemsToFieldErrors(problems));
      setError(formatProblems(problems));
      return;
    }
    setFieldErrors({});

    setLoading(true);
    setError('');
    setSuccessMessage('');
    setResult('');
    setWarnings(null);
    setNotSaved(false);

    try {
      const user = auth.currentUser;
      if (!user) {
        setError('You must be signed in to generate letters.');
        return;
      }
      const token = await user.getIdToken();

      const res = await fetch('/api/sop', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...pickFormFields(letterType, form),
          letterType,
          degreeLevel,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data?.error || 'Failed to generate your document. Please try again.');
        setFieldErrors(data?.fieldErrors ?? {});
      } else {
        setResult(cleanLetterText(String(data.result ?? '')));
        setWarnings(data.warnings ?? null);
        setNotSaved(data.saved === false);
        setGeneratedTitle(data.title || currentCfg.label);
        setSuccessMessage(`${currentCfg.label} generated successfully!`);
        incrementStat('sopsGenerated');

        // Remember these details so the user never has to re-enter them
        rememberProfile({
          fullName: form.name,
          currentDegree: form.degree,
          cgpa: form.cgpa,
          fieldOfInterest: form.field,
          workExperience: form.experience,
          achievements: form.achievements,
          careerGoals: form.goals,
          researchInterest: form.researchInterest,
          homeCountry: form.homeCountry,
          fundingSource: form.fundingSource,
          homeCountryTies: form.homeCountryTies,
          preferredCountry: form.destinationCountry,
          targetLevel: degreeLevel,
        });
        setTimeout(() => {
          document.getElementById('letter-result')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    if (!result) return;
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(generatedTitle || 'Admission_Letter').replace(/[^a-zA-Z0-9_-]/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadDoc = () => {
    if (!result) return;
    const header = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>' + generatedTitle + '</title><style>body{font-family:Calibri,Arial,sans-serif;font-size:12pt;line-height:1.5;margin:1in;} p{margin-bottom:12pt;}</style></head><body>';
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const body = result.split('\n\n').map(p => `<p>${esc(p).replace(/\n/g, '<br/>')}</p>`).join('');
    const footer = '</body></html>';
    const blob = new Blob([header + body + footer], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(generatedTitle || 'Admission_Letter').replace(/[^a-zA-Z0-9_-]/g, '_')}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  /* ── Styles ── */
  const inputCls = `w-full bg-[#12233A] border border-[#1D3350] text-[#F4F8FC] placeholder-[#5E7391]
    px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:border-[#2A6B63] focus:ring-2
    focus:ring-[#00D6A0]/15 transition mt-1`;

  // Same style, but red when the text in that box did not look real
  const fieldCls = (name: string) =>
    fieldErrors[name]
      ? inputCls.replace('border-[#1D3350]', 'border-[#FB7185]').replace('bg-[#12233A]', 'bg-[#2A1219]')
      : inputCls;

  const labelCls = `block text-[11px] font-bold text-[#00D6A0] uppercase tracking-wider`;
  const hintCls = `text-[11px] text-[#7488A3] mt-1 ml-0.5 leading-4`;
  const sectionCls = `text-[11px] font-bold text-[#7488A3] uppercase tracking-widest mb-3 mt-1`;

  return (
    <>
    <style>{`
      /* globals.css forces dark text on all inputs; this scoped block keeps this dark page readable. */
      .sop-page { color-scheme: dark; }
      .sop-page input, .sop-page textarea, .sop-page select {
        color: #F4F8FC !important;
        -webkit-text-fill-color: #F4F8FC !important;
        caret-color: #00D6A0;
      }
      .sop-page input::placeholder, .sop-page textarea::placeholder {
        color: #5E7391 !important;
        -webkit-text-fill-color: #5E7391 !important;
      }
      .sop-page input:-webkit-autofill, .sop-page textarea:-webkit-autofill, .sop-page select:-webkit-autofill {
        -webkit-text-fill-color: #F4F8FC !important;
        -webkit-box-shadow: 0 0 0 1000px #12233A inset !important;
        box-shadow: 0 0 0 1000px #12233A inset !important;
        caret-color: #00D6A0 !important;
      }
      .sop-page select option { background: #0E1A2B; color: #F4F8FC; }
      .sop-page a:focus-visible, .sop-page button:focus-visible { outline: 2px solid #00D6A0; outline-offset: 2px; }
      @media (max-width: 1023px) { .sop-page { padding-top: 56px; } }
    `}</style>
    <div
      className="sop-page min-h-screen bg-[#060D19] text-[#F4F8FC]"
      style={{ fontFamily: "'Nunito', system-ui, sans-serif" }}
    >
      {/* ── Page Header ── */}
      <div className="bg-[#091321] border-b border-[#1D3350] px-4 sm:px-6 py-4 sm:py-5">
        <div className="max-w-[1100px] mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 bg-[#0F2D2A] border border-[#1F7F68] text-[#00D6A0] text-[11px] font-semibold uppercase tracking-widest px-3 py-1 rounded-full mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FBBF24] inline-block" />
              AI Document Suite · Beta
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-[#F4F8FC]">AI Letter & SOP Suite</h1>
            <p className="text-sm text-[#7488A3] mt-0.5">
              Draft Statements of Purpose, recommendation letters, motivation letters and visa cover letters from your own details. Always review and edit before you use them.
            </p>
          </div>
          <Link
            href="/sop-history"
            className="self-start sm:self-auto text-xs font-bold px-4 py-2 rounded-xl border bg-[#0F2D2A] border-[#1F7F68] text-[#00D6A0] hover:bg-[#12403A] transition"
          >
            📂 Document History →
          </Link>
        </div>
      </div>

      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-5">
        {/* ── Document Type Selector Tabs ── */}
        <div className="bg-[#0E1A2B] rounded-2xl border border-[#1D3350] p-2 sm:p-2.5">
          <p className="text-[10px] font-bold text-[#7488A3] uppercase tracking-widest px-2 mb-2">
            Select Document To Generate:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            {(Object.keys(LETTER_CONFIGS) as LetterType[]).map((type) => {
              const cfg = LETTER_CONFIGS[type];
              const active = letterType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    setLetterType(type);
                    setError('');
                    setFieldErrors({});
                  }}
                  className={`text-left p-2.5 rounded-xl border text-xs font-bold transition flex flex-col items-start gap-1 ${
                    active
                      ? 'bg-gradient-to-r from-[#0E6B55] to-[#0B4A44] text-white border-[#1A8F73]'
                      : 'bg-[#12233A] border-[#1D3350] text-[#A9B8CC] hover:border-[#2A6B63] hover:text-[#F4F8FC]'
                  }`}
                >
                  <span className="text-base">{cfg.icon}</span>
                  <span className="truncate w-full">{cfg.label.split('(')[0].trim()}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Active Type Information Banner ── */}
        <div className="flex items-center gap-3 bg-[#0F2D2A] border border-[#1F7F68] rounded-xl px-4 py-3">
          <span className="text-2xl">{currentCfg.icon}</span>
          <div className="flex-1">
            <h3 className="text-xs font-bold text-[#F4F8FC]">{currentCfg.label}</h3>
            <p className="text-[11px] text-[#00D6A0]">{currentCfg.subtitle}</p>
          </div>
        </div>

        {/* ── Success banner ── */}
        {successMessage && (
          <div className="flex items-center justify-between gap-4 bg-[#0F2D2A] border border-[#1F7F68] text-[#00D6A0] text-sm rounded-xl px-4 sm:px-5 py-3.5">
            <div className="flex items-center gap-2 font-medium">
              <span>✅</span> {successMessage}
            </div>
            <button
              onClick={() => setSuccessMessage('')}
              className="text-[#00D6A0] hover:text-[#00D6A0] transition text-xs font-bold shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <AIDisclaimer dark />
        <SavedProfileNotice show={fromProfile} dark />

        {/* ── Form Card ── */}
        <div className="bg-[#0E1A2B] rounded-2xl border border-[#1D3350] overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-[#1D3350] flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-[#00D6A0] uppercase tracking-widest">Step 1</p>
              <h2 className="text-base sm:text-lg font-bold text-[#F4F8FC] mt-0.5">Required Details</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#7488A3] font-medium">Degree Level:</span>
              <select
                value={degreeLevel}
                onChange={(e) => setDegreeLevel(e.target.value as DegreeLevel)}
                className="text-xs bg-[#12233A] border border-[#1D3350] text-[#F4F8FC] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#2A6B63]"
              >
                <option value="Bachelor's">Bachelor's (BS / BA)</option>
                <option value="Master's">Master's (MS / MA / MBA)</option>
                <option value="PhD">Doctorate (PhD)</option>
              </select>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-6">
            {/* The boxes below change with the document type (see lib/letterFields.ts) */}
            {FORM_SECTIONS[letterType].map((section) => (
              <div key={`${letterType}-${section.title}`}>
                <p className={sectionCls}>{section.title}</p>
                {section.note && (
                  <p className="mb-3 rounded-lg bg-[#0F2D2A] px-3 py-2 text-xs font-semibold leading-5 text-[#7FE9CF]">
                    {section.note}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {section.fields.map((f) => (
                    <div key={f.name} className={f.fullWidth ? 'sm:col-span-2' : ''}>
                      <label className={labelCls}>
                        {f.label}
                        {f.required && <span className="text-[#FB7185]"> *</span>}
                        {f.badge && (
                          <span className="ml-1 text-[#FBBF24] normal-case font-bold tracking-normal">
                            ({f.badge})
                          </span>
                        )}
                      </label>
                      {f.multiline ? (
                        <textarea
                          name={f.name}
                          value={form[f.name]}
                          onChange={handleChange}
                          rows={f.rows ?? 3}
                          placeholder={f.placeholder}
                          className={`${fieldCls(f.name)} resize-none`}
                        />
                      ) : (
                        <input
                          name={f.name}
                          value={form[f.name]}
                          onChange={handleChange}
                          placeholder={f.placeholder}
                          className={fieldCls(f.name)}
                        />
                      )}
                      {f.hint && <p className={hintCls}>{f.hint}</p>}
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {/* ── Error ── */}
            {error && (
              <div role="alert" className="flex items-start gap-2 bg-[#2A1219] border border-[#5B2230] text-[#FB7185] text-sm rounded-xl px-4 py-3 whitespace-pre-line">
                <span className="shrink-0">⚠️</span> {error}
              </div>
            )}

            {/* ── Submit button ── */}
            <button
              type="button"
              onClick={generateLetter}
              disabled={loading || !isFormValid()}
              className="w-full bg-[#00D6A0] hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed
                text-[#03150F] font-bold py-3.5 rounded-full transition flex items-center justify-center gap-2 text-sm"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Drafting your {currentCfg.label}…
                </>
              ) : (
                `✨ Generate ${currentCfg.label.split('(')[0].trim()} Draft`
              )}
            </button>
          </div>
        </div>

        {/* ── Result Card ── */}
        {result && (
          <div
            id="letter-result"
            className="bg-[#0E1A2B] rounded-2xl border border-[#1D3350] overflow-hidden"
          >
            <div className="px-4 sm:px-6 py-4 border-b border-[#1D3350] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold text-[#00D6A0] uppercase tracking-widest">Step 2</p>
                <h2 className="text-base sm:text-lg font-bold text-[#F4F8FC] mt-0.5">
                  {generatedTitle || currentCfg.label}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-lg border transition
                    bg-[#12233A] border-[#1D3350] text-[#A9B8CC] hover:border-[#00D6A0] hover:text-[#00D6A0] hover:bg-[#0F2D2A]"
                >
                  {copied ? '✅ Copied!' : '📋 Copy Text'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-lg border transition
                    bg-[#12233A] border-[#1D3350] text-[#A9B8CC] hover:border-[#00D6A0] hover:text-[#00D6A0] hover:bg-[#0F2D2A]"
                >
                  💾 Download .txt
                </button>
                <button
                  type="button"
                  onClick={handleDownloadDoc}
                  className="flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-lg border bg-[#0F2D2A] border-[#1F7F68] text-[#00D6A0] hover:bg-[#12403A] transition"
                >
                  📄 Download .doc (Word)
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6">
              <DraftNotice dark />

              {notSaved && (
                <div role="alert" className="mb-3 rounded-xl border border-[#5B4A22] bg-[#2A2312] px-4 py-3 text-xs leading-relaxed text-[#FBBF24] font-semibold">
                  ⚠️ Your letter is ready, but we could not save it to your history. Copy or download it now so you do not lose it.
                </div>
              )}

              {warnings && warnings.unsupportedNumbers.length > 0 && (
                <div role="alert" className="mb-3 rounded-xl border border-[#5B2230] bg-[#2A1219] px-4 py-3 text-xs leading-relaxed text-[#FDA4AF] font-semibold">
                  ⚠️ Please check these figures: <b>{warnings.unsupportedNumbers.join(', ')}</b>. They were
                  not in the details you gave us, so the AI may have added them. Remove or correct
                  anything that is not true before you use this draft.
                </div>
              )}

              {warnings && warnings.placeholders > 0 && (
                <div className="mb-3 rounded-xl border border-[#24516A] bg-[#0F2433] px-4 py-3 text-xs leading-relaxed text-[#7DD3FC] font-semibold">
                  ✏️ This draft has {warnings.placeholders} [bracketed] part{warnings.placeholders === 1 ? '' : 's'}
                  for details we do not know. Replace each one with your own real information.
                </div>
              )}

              {!!warnings?.review?.claims.length && (
                <div role="alert" className="mb-3 rounded-xl border border-[#5B4A22] bg-[#2A2312] px-4 py-3 text-xs leading-relaxed text-[#FBBF24] font-semibold">
                  🔍 Check that these are true. We could not match them to your details:
                  <ul className="list-disc pl-5 mt-1">{warnings.review.claims.map((c) => <li key={c}>{c}</li>)}</ul>
                </div>
              )}

              {!!warnings?.review?.tips.length && (
                <div className="mb-3 rounded-xl border border-[#24516A] bg-[#0F2433] px-4 py-3 text-xs leading-relaxed text-[#7DD3FC] font-semibold">
                  💡 To make it stronger:
                  <ul className="list-disc pl-5 mt-1">{warnings.review.tips.map((t) => <li key={t}>{t}</li>)}</ul>
                </div>
              )}

              <div className="bg-[#12233A] border border-[#1D3350] rounded-xl p-4 sm:p-6">
                <p className="text-[#F4F8FC] text-sm leading-8 whitespace-pre-wrap font-sans">
                  {result}
                </p>
              </div>

              <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span className={`text-xs font-bold ${wordCountColor}`}>
                    {wordCount} words
                    {wordCount >= minW && wordCount <= maxW && ' ✓ typical document length'}
                    {wordCount > 0 && wordCount < minW && ' (short draft: add more details about yourself for a fuller letter)'}
                    {wordCount > maxW && ' (long draft: consider shortening it)'}
                  </span>
                  <p className="text-xs text-[#7488A3]">
                    Always review the draft, personalize it, and add specific faculty or laboratory names before you submit.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
}
