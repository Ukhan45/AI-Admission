'use client';

import { useEffect, useRef, useState } from 'react';
import { incrementStat } from '@/lib/stats';
import { auth } from '@/lib/firebase';
import { useAcademicProfile, rememberProfile, fillEmpty } from '@/lib/userProfile';
import SavedProfileNotice from '@/components/SavedProfileNotice';
import AIDisclaimer from '@/components/AIDisclaimer';
import { checkAnalyzerInput, formatToolProblems } from '@/lib/toolInputs';

type University = {
  name: string;
  program?: string;
  country: string;
  match: number;
  requirement_cgpa: string;
  tuition: string;
  ielts_required: string;
  verdict: 'Safe' | 'Target' | 'Reach';
};

type Improvement = {
  action: string;
  impact: 'High' | 'Medium' | 'Low';
  timeline: string;
};

type Country = {
  name: string;
  why: string;
  avg_cost: string;
  ielts_needed: string;
};

type AnalysisResult = {
  verified_programs?: { university: string; program: string; requirements: string; url: string; checked: string; ielts?: { ok: boolean; text: string } | null }[];
  score_breakdown?: { area: string; score: number; reason: string }[];
  overall_score: number;
  verdict: string;
  strengths: string[];
  weaknesses: string[];
  universities: University[];
  improvements: Improvement[];
  countries: Country[];
};

/* ── UniQuest verdict colours ── */
const verdictConfig = {
  Safe:   { badge: 'bg-[#0F2D2A] text-[#34E0B1] border-[#1F7F68]',     bar: 'bg-[#00D6A0]' },
  Target: { badge: 'bg-[#3A3016] text-[#FBBF24] border-[#FBBF24]/30',  bar: 'bg-[#FBBF24]' },
  Reach:  { badge: 'bg-[#2A2350] text-[#C4B5FD] border-[#4C3F8F]',     bar: 'bg-[#A78BFA]' },
};

const impactConfig = {
  High:   'bg-[#2A1219] text-[#FB7185] border border-[#5B2230]',
  Medium: 'bg-[#3A3016] text-[#FBBF24] border border-[#FBBF24]/30',
  Low:    'bg-[#12233A] text-[#A9B8CC] border border-[#1D3350]',
};

function ScoreRing({ score }: { score: number }) {
  const color = score >= 70 ? '#00D6A0' : score >= 45 ? '#FBBF24' : '#FB7185';
  const r = 54;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <div className="relative w-36 h-36 mx-auto">
      <svg viewBox="0 0 120 120" className="w-36 h-36 -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#17304A" strokeWidth="10" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10"
          strokeDasharray={`${dash} ${circ - dash}`} strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 1s ease' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-[#F4F8FC]">{score}</span>
        <span className="text-xs text-[#7488A3]">/ 100</span>
      </div>
    </div>
  );
}

const inputCls = `w-full bg-[#12233A] border border-[#1D3350] text-[#F4F8FC] placeholder-[#5E7391]
  px-3.5 py-2.5 rounded-xl text-sm focus:outline-none focus:border-[#2A6B63] focus:ring-2
  focus:ring-[#00D6A0]/15 transition`;
const labelCls = `block text-[11px] font-bold text-[#00D6A0] uppercase tracking-widest mb-1.5`;
const hintCls  = `text-[11px] text-[#7488A3] mt-1`;

export default function ProfileAnalyzer() {
  // Load the page fonts once
  useEffect(() => {
    const href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Bricolage+Grotesque:wght@500;600;700&display=swap';
    if (document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }, []);

  const [form, setForm] = useState({
    cgpa: '', degree: '', ielts: '', budget: '', country: '', field: '', level: 'MS', matric: '', inter: '',
    experience: '', research: '', jobDuration: '', researchLevel: '',
  });
  const [result, setResult]             = useState<AnalysisResult | null>(null);
  const [error, setError]               = useState('');
  const [loading, setLoading]           = useState(false);

  // ── Saved profile: pre-fill once (only fields the user hasn't typed in) ──
  const { profile } = useAcademicProfile();
  const [fromProfile, setFromProfile] = useState(false);
  const applied = useRef(false);

  useEffect(() => {
    if (!profile || applied.current) return;
    applied.current = true;
    const level = profile.targetLevel === "Bachelor's" ? 'BS' : 'MS';
    const incoming = {
      cgpa: profile.cgpa, matric: profile.matric, inter: profile.inter,
      degree: level === 'MS' ? profile.currentDegree : '',
      ielts: profile.ielts, budget: profile.budget,
      country: /^any/i.test(profile.preferredCountry ?? '') ? '' : profile.preferredCountry,
      field: profile.fieldOfInterest,
      experience: profile.workExperience,
    };
    setForm((f) => fillEmpty({ ...f, level: profile.targetLevel ? level : f.level }, incoming));
    if (Object.values(incoming).some(Boolean)) setFromProfile(true);
  }, [profile]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const analyze = async () => {
    const missing = form.level === 'MS'
      ? !form.cgpa || !form.degree || !form.budget || !form.country
      : !form.matric || !form.inter || !form.degree || !form.budget || !form.country;
    if (missing) { setError('Please fill in all required fields.'); return; }

    // Stop impossible numbers and random text before spending an AI request
    const problems = checkAnalyzerInput({ ...form });
    if (problems.length) { setError(formatToolProblems(problems)); return; }

    setLoading(true); setError(''); setResult(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) { setError('You must be logged in.'); return; }

      const res = await fetch('/api/analyzer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) { setError(data.error || 'Analysis failed. Please try again.'); return; }

      setResult(data.result);
      incrementStat('profilesAnalyzed');

      // Remember these details so the user never has to re-enter them
      rememberProfile({
        targetLevel: form.level === 'MS' ? "Master's" : "Bachelor's",
        cgpa: form.level === 'MS' ? form.cgpa : '',
        matric: form.level === 'BS' ? form.matric : '',
        inter: form.level === 'BS' ? form.inter : '',
        currentDegree: form.level === 'MS' ? form.degree : '',
        ielts: form.ielts,
        budget: form.budget,
        preferredCountry: /^any/i.test(form.country.trim()) ? '' : form.country,
        fieldOfInterest: form.field,
        workExperience: form.experience,
      });
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <style>{`
      /* globals.css forces dark text on all inputs; this scoped block keeps this dark page readable. */
      .pa-page { color-scheme: dark; }
      .pa-page input, .pa-page textarea, .pa-page select {
        color: #F4F8FC !important;
        -webkit-text-fill-color: #F4F8FC !important;
        caret-color: #00D6A0;
      }
      .pa-page input::placeholder, .pa-page textarea::placeholder {
        color: #5E7391 !important;
        -webkit-text-fill-color: #5E7391 !important;
      }
      .pa-page input:-webkit-autofill, .pa-page select:-webkit-autofill {
        -webkit-text-fill-color: #F4F8FC !important;
        -webkit-box-shadow: 0 0 0 1000px #12233A inset !important;
        box-shadow: 0 0 0 1000px #12233A inset !important;
        caret-color: #00D6A0 !important;
      }
      .pa-page select option { background: #0E1A2B; color: #F4F8FC; }
      .pa-page a:focus-visible, .pa-page button:focus-visible { outline: 2px solid #00D6A0; outline-offset: 2px; }
      @media (max-width: 1023px) { .pa-page { padding-top: 56px; } }
    `}</style>
    <div className="pa-page min-h-screen bg-[#060D19] text-[#F4F8FC]" style={{ fontFamily: "'Nunito', system-ui, sans-serif" }}>

      {/* ── Page Header ── */}
      <div className="bg-[#091321] border-b border-[#1D3350] px-6 py-5">
        <div className="max-w-[1100px] mx-auto">
          <span className="inline-flex items-center gap-1.5 bg-[#0F2D2A] border border-[#1F7F68] text-[#00D6A0] text-[11px] font-semibold uppercase tracking-widest px-3 py-1 rounded-full mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FBBF24] inline-block"></span>
            Admissions Tools
          </span>
          <h1 className="text-2xl font-bold text-[#F4F8FC]">Profile Analyzer</h1>
          <p className="text-sm text-[#7488A3] mt-0.5">Get a personalized competitiveness score, university matches, and improvement roadmap.</p>
        </div>
      </div>

      <div className="max-w-[1100px] mx-auto px-6 py-6">

        <AIDisclaimer context="results" dark />
        <SavedProfileNotice show={fromProfile} dark />

        {/* ── Form Card ── */}
        <div className="rounded-2xl bg-[#0E1A2B] border border-[#1D3350] overflow-hidden mb-6">

            {/* Card header */}
            <div className="px-6 py-4 border-b border-[#1D3350]">
              <p className="text-[11px] font-bold text-[#00D6A0] uppercase tracking-widest">Step 1</p>
              <h2 className="text-lg font-bold text-[#F4F8FC] mt-0.5">Your Academic Profile</h2>
            </div>

            <div className="p-5 md:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

                <div>
                  <label className={labelCls}>Applying For</label>
                  <select name="level" value={form.level} onChange={handleChange} className={inputCls}>
                    <option value="MS">MS (Masters)</option>
                    <option value="BS">BS (Undergraduate)</option>
                  </select>
                  <p className={hintCls}>Select whether you're applying for BS or MS</p>
                </div>

                {form.level === 'MS' ? (
                  <div>
                    <label className={labelCls}>CGPA <span className="text-[#FB7185]">*</span></label>
                    <input name="cgpa" value={form.cgpa} onChange={handleChange} placeholder="e.g. 3.8" className={inputCls} />
                    <p className={hintCls}>Out of 4.0 scale</p>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className={labelCls}>Matric % <span className="text-[#FB7185]">*</span></label>
                      <input name="matric" value={form.matric} onChange={handleChange} placeholder="e.g. 85" className={inputCls} />
                      <p className={hintCls}>Percentage (0–100)</p>
                    </div>
                    <div>
                      <label className={labelCls}>Intermediate % <span className="text-[#FB7185]">*</span></label>
                      <input name="inter" value={form.inter} onChange={handleChange} placeholder="e.g. 80" className={inputCls} />
                      <p className={hintCls}>Percentage (0–100)</p>
                    </div>
                  </>
                )}

                <div>
                  <label className={labelCls}>Degree <span className="text-[#FB7185]">*</span></label>
                  <input name="degree" value={form.degree} onChange={handleChange}
                    placeholder={form.level === 'MS' ? 'e.g. BS Software Engineering' : 'e.g. Pre-Engineering'}
                    className={inputCls} />
                  <p className={hintCls}>Your completed degree</p>
                </div>

                <div>
                  <label className={labelCls}>Field of Interest</label>
                  <input name="field" value={form.field} onChange={handleChange}
                    placeholder="e.g. Cyber Security, AI" className={inputCls} />
                  <p className={hintCls}>What you want to study</p>
                </div>

                <div>
                  <label className={labelCls}>IELTS Score</label>
                  <input name="ielts" value={form.ielts} onChange={handleChange}
                    placeholder="e.g. 7.0 (leave blank if not taken)" className={inputCls} />
                  <p className={hintCls}>Leave blank if not taken</p>
                </div>

                <div>
                  <label className={labelCls}>Monthly Budget (USD) <span className="text-[#FB7185]">*</span></label>
                  <input name="budget" value={form.budget} onChange={handleChange}
                    placeholder="e.g. 1000" className={inputCls} />
                  <p className={hintCls}>Amount in USD per month</p>
                </div>

                <div>
                  <label className={labelCls}>Preferred Country <span className="text-[#FB7185]">*</span></label>
                  <input name="country" value={form.country} onChange={handleChange}
                    placeholder="e.g. Germany or Any" className={inputCls} />
                  <p className={hintCls}>Type "Any" for global results</p>
                </div>

                <div>
                  <label htmlFor="pa-jobDuration" className={labelCls}>Work experience length</label>
                  <select id="pa-jobDuration" name="jobDuration" value={form.jobDuration} onChange={handleChange} className={inputCls}>
                      <option value="">Select (optional)</option>
                      <option value="none">None</option>
                      <option value="under6">Under 6 months</option>
                      <option value="6to12">6 to 12 months</option>
                      <option value="1to2">1 to 2 years</option>
                      <option value="over2">More than 2 years</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pa-researchLevel" className={labelCls}>Highest research level</label>
                  <select id="pa-researchLevel" name="researchLevel" value={form.researchLevel} onChange={handleChange} className={inputCls}>
                      <option value="">Select (optional)</option>
                      <option value="none">None</option>
                      <option value="project">Final year project</option>
                      <option value="thesis">Research thesis</option>
                      <option value="paper">Published paper</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="pa-experience" className={labelCls}>Internship / Work Experience</label>
                  <textarea id="pa-experience" name="experience" value={form.experience} onChange={handleChange} rows={3} maxLength={1000}
                    placeholder="e.g. Software Developer for 2 years: built web applications and fixed security bugs" className={inputCls} />
                  <p className={hintCls}>Optional. Role, duration and main tasks</p>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="pa-research" className={labelCls}>Research / Projects</label>
                  <textarea id="pa-research" name="research" value={form.research} onChange={handleChange} rows={3} maxLength={1000}
                    placeholder="e.g. Final year project, thesis or published paper" className={inputCls} />
                  <p className={hintCls}>Optional. What you did and your part in it</p>
                </div>
              </div>

              {error && (
                <div role="alert" className="mt-4 flex items-start gap-2 bg-[#2A1219] border border-[#5B2230] text-[#FB7185] text-sm rounded-xl px-4 py-3 whitespace-pre-line">
                  <span>⚠️</span> {error}
                </div>
              )}

              {/* Analyze button — UniQuest primary green CTA */}
              <button onClick={analyze} disabled={loading}
                className="mt-5 w-full bg-[#00D6A0] hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed
                  text-[#03150F] font-bold py-3.5 rounded-full transition flex items-center justify-center gap-2 text-sm">
                {loading ? (
                  <>
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                    </svg>
                    Analyzing your profile…
                  </>
                ) : '🔍 Analyze My Profile'}
              </button>
            </div>
          </div>

        {/* ── Results ── */}
        {result && (
          <div className="space-y-4">

            {/* Score + Verdict */}
            <div className="rounded-2xl bg-[#0E1A2B] border border-[#1D3350] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#1D3350]">
                <p className="text-[11px] font-bold text-[#00D6A0] uppercase tracking-widest">Step 2</p>
                <h2 className="text-lg font-bold text-[#F4F8FC] mt-0.5">Analysis Result</h2>
              </div>
              <div className="p-5 md:p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  <div className="text-center">
                    <p className="text-[#7488A3] text-xs uppercase tracking-widest mb-4">Competitiveness Score</p>
                    <ScoreRing score={result.overall_score} />
                  </div>
                  <div className="space-y-4">
                    <p className="text-[#A9B8CC] text-sm leading-relaxed italic border-l-2 border-[#00D6A0] pl-3">
                      "{result.verdict}"
                    </p>
                    <div>
                      <p className="text-[11px] font-bold text-[#00D6A0] uppercase tracking-widest mb-2">Strengths</p>
                      <ul className="space-y-1.5">
                        {result.strengths.map((s, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-[#F4F8FC]">
                            <span className="text-[#00D6A0] mt-0.5 shrink-0">✓</span> {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-[#FB7185] uppercase tracking-widest mb-2">Weaknesses</p>
                      <ul className="space-y-1.5">
                        {result.weaknesses.map((w, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-[#F4F8FC]">
                            <span className="text-[#FB7185] mt-0.5 shrink-0">✗</span> {w}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {!!result.score_breakdown?.length && (
                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {result.score_breakdown.map((b) => (
                      <div key={b.area} className="bg-[#12233A] border border-[#1D3350] rounded-xl p-4">
                        <div className="flex justify-between text-sm font-bold text-[#F4F8FC]">
                          <span>{b.area}</span><span className="tabular-nums">{b.score}/100</span>
                        </div>
                        <div aria-hidden="true" className="mt-2 h-1.5 rounded-full bg-[#1D3350] overflow-hidden">
                          <div className="h-full bg-[#00D6A0]" style={{ width: `${b.score}%` }} />
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#A9B8CC]">{b.reason}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {!!result.verified_programs?.length && (
              <div className="rounded-2xl border border-[#00D6A0]/40 bg-[#12233A] p-5">
                <h3 className="text-base font-bold text-[#F4F8FC]">Checked on official university pages</h3>
                <div className="mt-3 space-y-4">
                  {result.verified_programs.map((p) => (
                    <div key={p.url}>
                      <p className="text-sm font-bold text-[#F4F8FC]">{p.program}, {p.university}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#A9B8CC]">{p.requirements}</p>
                      {p.ielts && (
                        <p className={`mt-1 text-xs font-semibold ${p.ielts.ok ? 'text-[#00D6A0]' : 'text-[#FBBF24]'}`}>
                          {p.ielts.ok ? '✓' : '!'} {p.ielts.text}
                        </p>
                      )}
                      <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-xs text-[#00D6A0] underline">Official page</a>
                      <span className="text-xs text-[#7488A3]"> · Last checked {p.checked}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Universities */}
            <div className="rounded-2xl bg-[#0E1A2B] border border-[#1D3350] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#1D3350]">
                <p className="text-[11px] font-bold text-[#00D6A0] uppercase tracking-widest">Matches</p>
                <h2 className="text-lg font-bold text-[#F4F8FC] mt-0.5">🏛️ University Matches</h2>
              </div>
              <div className="p-5 md:p-6 space-y-3">
                {result.universities.map((uni, i) => {
                  const vc = verdictConfig[uni.verdict] ?? verdictConfig.Target;
                  return (
                    <div key={i} className="bg-[#12233A] border border-[#1D3350] rounded-xl p-4 hover:border-[#2A6B63] transition">
                      <div className="flex items-start justify-between mb-2 gap-3">
                        <div>
                          <p className="font-semibold text-[#F4F8FC] text-sm">{uni.name}</p>
                          <p className="text-xs text-[#7488A3]">{uni.country}</p>
                          {uni.program && <p className="text-xs text-[#A9B8CC] mt-0.5">{uni.program}</p>}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-bold text-[#F4F8FC] tabular-nums">{uni.match}%</span>
                          <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${vc.badge}`}>
                            {uni.verdict}
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 bg-[#17304A] rounded-full overflow-hidden mb-3">
                        <div className={`h-full rounded-full ${vc.bar}`}
                          style={{ width: `${uni.match}%`, transition: 'width 1s ease' }} />
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs text-[#7488A3]">
                        <span>Min CGPA: <strong className="text-[#F4F8FC]">{uni.requirement_cgpa}</strong></span>
                        <span>Tuition: <strong className="text-[#F4F8FC]">{uni.tuition}</strong></span>
                        <span>IELTS: <strong className="text-[#F4F8FC]">{uni.ielts_required}</strong></span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Countries */}
            <div className="rounded-2xl bg-[#0E1A2B] border border-[#1D3350] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#1D3350]">
                <p className="text-[11px] font-bold text-[#00D6A0] uppercase tracking-widest">Destinations</p>
                <h2 className="text-lg font-bold text-[#F4F8FC] mt-0.5">🌍 Recommended Countries</h2>
              </div>
              <div className="p-5 md:p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {result.countries.map((c, i) => (
                    <div key={i} className="bg-[#12233A] border border-[#1D3350] rounded-xl p-4 hover:border-[#2A6B63] transition">
                      <p className="font-bold text-[#F4F8FC] text-sm mb-1">{c.name}</p>
                      <p className="text-xs text-[#A9B8CC] mb-3 leading-relaxed">{c.why}</p>
                      <div className="flex gap-3 text-xs text-[#7488A3]">
                        <span>💰 {c.avg_cost}</span>
                        <span>🌍 IELTS: {c.ielts_needed}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Improvements */}
            <div className="rounded-2xl bg-[#0E1A2B] border border-[#1D3350] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#1D3350]">
                <p className="text-[11px] font-bold text-[#00D6A0] uppercase tracking-widest">Next Steps</p>
                <h2 className="text-lg font-bold text-[#F4F8FC] mt-0.5">🚀 Improvement Roadmap</h2>
              </div>
              <div className="p-5 md:p-6 space-y-3">
                {result.improvements.map((item, i) => (
                  <div key={i} className="flex items-start gap-4 bg-[#12233A] border border-[#1D3350] rounded-xl p-4 hover:border-[#2A6B63] transition">
                    <div className="w-7 h-7 rounded-full bg-[#0F2D2A] border border-[#1F7F68] text-[#00D6A0] flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#F4F8FC]">{item.action}</p>
                      <p className="text-xs text-[#7488A3] mt-1">⏱ {item.timeline}</p>
                    </div>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${impactConfig[item.impact]}`}>
                      {item.impact}
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
    </>
  );
}