'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { countUniversitySearch, saveRecentUniversityMatches } from '@/lib/accountStats';
import { auth } from '@/lib/firebase';
import { checkFinderInput, formatToolProblems } from '@/lib/toolInputs';
import { useAcademicProfile, rememberProfile, fillEmpty } from '@/lib/userProfile';
import SavedProfileNotice from '@/components/SavedProfileNotice';
import AIDisclaimer from '@/components/AIDisclaimer';

interface University {
  name: string;
  country: string;
  city: string;
  tuition: string;
  language: string;
  ieltsRequired: string;
  programs: string[];
  admissionChance: 'High' | 'Medium' | 'Low';
  website: string;
}

const INTAKE_OPTIONS  = ['Any', 'Fall (Sep)', 'Spring (Jan)', 'Winter (Jan/Feb)', 'Summer'];
const RANKING_OPTIONS = ['Any', 'Top 100', 'Top 200', 'Top 500'];
const SORT_OPTIONS    = [
  { label: 'Default',             value: 'default'      },
  { label: 'Tuition: Low → High', value: 'tuition_asc'  },
  { label: 'Tuition: High → Low', value: 'tuition_desc' },
  { label: 'Best Fit First (AI estimate)', value: 'chance' },
  { label: 'Country A → Z',       value: 'country'       },
];

const chanceOrder = { High: 0, Medium: 1, Low: 2 };

function parseTuition(t: string): number {
  const n = parseInt(t.replace(/[^0-9]/g, ''), 10);
  return isNaN(n) ? 999999 : n;
}

function sortResults(results: University[], sort: string): University[] {
  const arr = [...results];
  if (sort === 'tuition_asc')  return arr.sort((a, b) => parseTuition(a.tuition) - parseTuition(b.tuition));
  if (sort === 'tuition_desc') return arr.sort((a, b) => parseTuition(b.tuition) - parseTuition(a.tuition));
  if (sort === 'chance')       return arr.sort((a, b) => chanceOrder[a.admissionChance] - chanceOrder[b.admissionChance]);
  if (sort === 'country')      return arr.sort((a, b) => a.country.localeCompare(b.country));
  return arr;
}

const chanceCfg = {
  High:   {
    badge: 'bg-[#0F2D2A] text-[#34E0B1] border-[#1F7F68]',
    dot:   'bg-[#00D6A0]',
    card:  'border-l-[#00D6A0]',
  },
  Medium: {
    badge: 'bg-[#3A3016] text-[#FBBF24] border-[#FBBF24]/30',
    dot:   'bg-[#FBBF24]',
    card:  'border-l-[#FBBF24]',
  },
  Low: {
    badge: 'bg-[#2A1219] text-[#FB7185] border-[#5B2230]',
    dot:   'bg-[#FB7185]',
    card:  'border-l-[#FB7185]',
  },
};

const inputCls = `
  w-full bg-[#12233A] border border-[#1D3350] text-[#F4F8FC] placeholder-[#5E7391]
  px-3.5 py-2.5 rounded-xl text-sm
  focus:outline-none focus:border-[#2A6B63] focus:ring-2 focus:ring-[#00D6A0]/15
  transition
`.trim();

const labelCls = `block text-[11px] font-bold text-[#00D6A0] uppercase tracking-widest mb-1.5`;
const hintCls  = `text-[11px] text-[#7488A3] mt-1`;

export default function Universities() {
  // Load the page fonts once
  useEffect(() => {
    const href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Bricolage+Grotesque:wght@500;600;700&display=swap';
    if (document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }, []);

  const [filters, setFilters] = useState({
    degree: '', country: '', budget: '', ielts: '', gpa: '', intake: 'Any', ranking: 'Any',
  });
  const [results,  setResults]  = useState<University[]>([]);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [searched, setSearched] = useState(false);
  const [sort,     setSort]     = useState('default');

  // ── Saved profile: pre-fill once (only fields the user hasn't typed in) ──
  const { profile } = useAcademicProfile();
  const [fromProfile, setFromProfile] = useState(false);
  const applied = useRef(false);

  useEffect(() => {
    if (!profile || applied.current) return;
    applied.current = true;
    const incoming = {
      degree: profile.fieldOfInterest,
      country: /^any/i.test(profile.preferredCountry ?? '') ? '' : profile.preferredCountry,
      budget: profile.budget, ielts: profile.ielts, gpa: profile.cgpa,
    };
    setFilters((f) => ({
      ...fillEmpty(f, incoming),
      intake:  f.intake  === 'Any' && profile.intake  ? profile.intake  : f.intake,
      ranking: f.ranking === 'Any' && profile.ranking ? profile.ranking : f.ranking,
    }));
    if (Object.values(incoming).some(Boolean) || profile.intake || profile.ranking) setFromProfile(true);
  }, [profile]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSelect = (key: string, value: string) =>
    setFilters({ ...filters, [key]: value });

  const search = async () => {
    if (!filters.degree || !filters.country) {
      setError('Please enter at least a Degree and Country.');
      return;
    }

    // Stop impossible numbers and random text before spending an AI request
    const problems = checkFinderInput({ ...filters });
    if (problems.length) { setError(formatToolProblems(problems)); return; }

    setLoading(true); setError(''); setResults([]); setSearched(false);
    try {
      // Like every other AI tool, the search needs a signed-in account
      const token = await auth.currentUser?.getIdToken();
      if (!token) { setError('Please sign in to search universities.'); return; }

      const res = await fetch('/api/universities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(filters),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) { setError('Your session has expired. Please sign in again.'); return; }
      if (!res.ok) { setError(data?.error || 'Something went wrong. Please try again.'); return; }
      setResults(data.universities || []);
      setSearched(true);
      countUniversitySearch();
      saveRecentUniversityMatches(data.universities || []);

      // Remember these details so the user never has to re-enter them
      rememberProfile({
        fieldOfInterest: filters.degree,
        preferredCountry: /^any/i.test(filters.country.trim()) ? '' : filters.country,
        budget: filters.budget,
        ielts: /^no/i.test(filters.ielts.trim()) ? '' : filters.ielts,
        cgpa: filters.gpa,
        intake: filters.intake,
        ranking: filters.ranking,
      });
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const sorted    = sortResults(results, sort);
  const highCount = results.filter(r => r.admissionChance === 'High').length;
  const medCount  = results.filter(r => r.admissionChance === 'Medium').length;
  const lowCount  = results.filter(r => r.admissionChance === 'Low').length;

  return (
    <div
      className="fp-page min-h-screen text-[#F4F8FC]"
      style={{
        background: '#060D19',
        fontFamily: "'Nunito', system-ui, sans-serif",
      }}
    >
      <style>{`
        /* globals.css forces dark text on all inputs; this scoped block keeps this dark page readable. */
        .fp-page { color-scheme: dark; }
        .fp-page input, .fp-page select {
          color: #F4F8FC !important;
          -webkit-text-fill-color: #F4F8FC !important;
          caret-color: #00D6A0;
        }
        .fp-page input::placeholder {
          color: #5E7391 !important;
          -webkit-text-fill-color: #5E7391 !important;
        }
        .fp-page select option { background: #0E1A2B; color: #F4F8FC; }
        .fp-page a:focus-visible, .fp-page button:focus-visible { outline: 2px solid #00D6A0; outline-offset: 2px; }
        @media (max-width: 1023px) { .fp-page { padding-top: 56px !important; } }
      `}</style>

      {/* ── Page header ── */}
      <div className="bg-[#091321] border-b border-[#1D3350] px-4 sm:px-6 py-4 sm:py-5">
        <div className="max-w-[1100px] mx-auto">
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest
              px-3 py-1 rounded-full border mb-3"
            style={{
              background: '#0F2D2A',
              borderColor: '#1F7F68',
              color: '#00D6A0',
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#FBBF24] inline-block" />
            University Search
          </span>

          <h1 className="text-xl sm:text-2xl font-bold text-[#F4F8FC]">University Finder</h1>
          <p className="text-sm text-[#7488A3] mt-0.5">
            Search real universities based on your profile, budget, and preferences.
          </p>
        </div>
      </div>

      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-4 sm:py-6">

        <AIDisclaimer context="results" dark />
        <SavedProfileNotice show={fromProfile} dark />

        {/* ── Filter card ── */}
        <div
          className="rounded-2xl bg-[#0E1A2B] border border-[#1D3350] p-4 sm:p-6 mb-5"
          style={{ boxShadow: 'none' }}
        >
          <h2
            className="text-[11px] font-bold uppercase tracking-widest mb-4 sm:mb-5"
            style={{ color: '#00D6A0' }}
          >
            Search Filters
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">

            {/* Degree */}
            <div>
              <label className={labelCls}>
                Field / Degree <span className="text-[#FB7185]">*</span>
              </label>
              <input
                name="degree"
                value={filters.degree}
                onChange={handleChange}
                placeholder="e.g. Computer Science, MBA, Law"
                className={inputCls}
              />
              <p className={hintCls}>Your intended field of study</p>
            </div>

            {/* Country */}
            <div>
              <label className={labelCls}>
                Country <span className="text-[#FB7185]">*</span>
              </label>
              <input
                name="country"
                value={filters.country}
                onChange={handleChange}
                placeholder='e.g. Germany, Canada, or Any'
                className={inputCls}
              />
              <p className={hintCls}>Preferred country or "Any"</p>
            </div>

            {/* Budget */}
            <div>
              <label className={labelCls}>Monthly Budget (USD)</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7488A3] text-sm font-medium pointer-events-none">
                  $
                </span>
                <input
                  name="budget"
                  value={filters.budget}
                  onChange={handleChange}
                  placeholder="e.g. 1000"
                  className={`${inputCls} pl-8`}
                  inputMode="numeric"
                />
              </div>
              <p className={hintCls}>Leave blank to see all options</p>
            </div>

            {/* IELTS */}
            <div>
              <label className={labelCls}>IELTS Score</label>
              <input
                name="ielts"
                value={filters.ielts}
                onChange={handleChange}
                placeholder='e.g. 7.0  or  No IELTS'
                className={inputCls}
                inputMode="decimal"
              />
              <p className={hintCls}>Type "No IELTS" if not taken</p>
            </div>

            {/* GPA */}
            <div>
              <label className={labelCls}>GPA / Academic Score</label>
              <input
                name="gpa"
                value={filters.gpa}
                onChange={handleChange}
                placeholder="e.g. 3.5 / 4.0 or 75%"
                className={inputCls}
                inputMode="decimal"
              />
              <p className={hintCls}>Used for an AI estimate of fit, not a prediction</p>
            </div>

            {/* Intake */}
            <div>
              <label className={labelCls}>Intake Season</label>
              <div className="flex flex-wrap gap-1.5">
                {INTAKE_OPTIONS.map(opt => (
                  <button
                    key={opt}
                    onClick={() => handleSelect('intake', opt)}
                    className="text-xs px-3 py-1.5 rounded-lg border font-medium transition"
                    style={
                      filters.intake === opt
                        ? { background: 'linear-gradient(90deg, #0E6B55 0%, #0B4A44 100%)', color: '#fff', borderColor: '#1A8F73' }
                        : { background: '#12233A', color: '#A9B8CC', borderColor: '#1D3350' }
                    }
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <p className={hintCls}>Preferred enrollment period</p>
            </div>

            {/* Ranking */}
            <div className="sm:col-span-2">
              <label className={labelCls}>Ranking Preference</label>
              <div className="flex flex-wrap gap-2">
                {RANKING_OPTIONS.map(opt => (
                  <button
                    key={opt}
                    onClick={() => handleSelect('ranking', opt)}
                    className="text-xs px-4 py-1.5 rounded-lg border font-medium transition"
                    style={
                      filters.ranking === opt
                        ? { background: 'linear-gradient(90deg, #0E6B55 0%, #0B4A44 100%)', color: '#fff', borderColor: '#1A8F73' }
                        : { background: '#12233A', color: '#A9B8CC', borderColor: '#1D3350' }
                    }
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <p className={hintCls}>Filter by global university ranking</p>
            </div>

          </div>

          {/* Error */}
          {error && (
            <div role="alert" className="mt-4 flex items-start gap-2 bg-[#2A1219] border border-[#5B2230] text-[#FB7185] text-sm rounded-xl px-4 py-3 whitespace-pre-line">
              <span className="shrink-0">⚠️</span> {error}
            </div>
          )}

          {/* Search button */}
          <button
            onClick={search}
            disabled={loading}
            className="mt-4 sm:mt-5 w-full text-[#03150F] font-bold py-3.5 rounded-full transition
              flex items-center justify-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ background: '#00D6A0' }}
            onMouseEnter={e => { if (!loading) (e.currentTarget as HTMLButtonElement).style.filter = 'brightness(1.1)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.filter = ''; }}
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Searching universities…
              </>
            ) : (
              <>🔍 Find Universities</>
            )}
          </button>
        </div>

        {/* ── Empty state ── */}
        {searched && results.length === 0 && (
          <div
            className="text-center py-16 rounded-2xl bg-[#0E1A2B] border border-[#1D3350]"
            style={{ boxShadow: 'none' }}
          >
            <p className="text-4xl mb-3">🎓</p>
            <p className="text-[#F4F8FC] font-semibold">No universities found.</p>
            <p className="text-[#7488A3] text-sm mt-1">
              Try adjusting your filters or broadening your country.
            </p>
          </div>
        )}

        {/* ── Results ── */}
        {results.length > 0 && (
          <div>
            {/* Summary bar */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-[#A9B8CC] text-sm">
                  <span className="text-[#F4F8FC] font-bold">{results.length}</span> universities found
                </p>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {highCount > 0 && (
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#0F2D2A] text-[#34E0B1] border border-[#1F7F68]">
                      {highCount} High fit
                    </span>
                  )}
                  {medCount > 0 && (
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#3A3016] text-[#FBBF24] border border-[#FBBF24]/30">
                      {medCount} Medium fit
                    </span>
                  )}
                  {lowCount > 0 && (
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#2A1219] text-[#FB7185] border border-[#5B2230]">
                      {lowCount} Low fit
                    </span>
                  )}
                </div>
              </div>

              {/* Sort dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#7488A3] font-medium">Sort:</span>
                <select
                  value={sort}
                  onChange={e => setSort(e.target.value)}
                  className="text-xs bg-[#12233A] border border-[#1D3350] text-[#F4F8FC] rounded-lg px-2.5 py-1.5
                    focus:outline-none focus:border-[#2A6B63] transition"
                >
                  {SORT_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* University cards */}
            <div className="space-y-3">
              {sorted.map((uni, i) => {
                const cfg = chanceCfg[uni.admissionChance] ?? chanceCfg.Medium;
                return (
                  <div
                    key={i}
                    className={`rounded-2xl bg-[#0E1A2B] border border-[#1D3350] border-l-4 ${cfg.card} p-4 sm:p-5 transition hover:bg-[#12233A]`}
                    style={{ boxShadow: 'none' }}
                  >
                    {/* Card header */}
                    <div className="flex items-start justify-between gap-3 mb-3 sm:mb-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-0.5">
                          <h3 className="font-bold text-[#F4F8FC] text-sm sm:text-base">{uni.name}</h3>
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${cfg.badge}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot} shrink-0`} />
                            {uni.admissionChance} fit (AI estimate)
                          </span>
                        </div>
                        <p className="text-sm text-[#7488A3]">📍 {uni.city}, {uni.country}</p>
                      </div>

                      {uni.website && uni.website !== 'N/A' && (
                        <a
                          href={uni.website.startsWith('http') ? uni.website : `https://${uni.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg border transition"
                          style={{
                            color: '#00D6A0',
                            borderColor: '#1F7F68',
                            background: '#0F2D2A',
                          }}
                          onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.background = '#12403A'; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.background = '#0F2D2A'; }}
                        >
                          Visit →
                        </a>
                      )}
                    </div>

                    {/* Info chips — 1 col on mobile, 3 on sm+ */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
                      {[
                        { label: 'Tuition',       value: uni.tuition       },
                        { label: 'Language',       value: uni.language      },
                        { label: 'IELTS Required', value: uni.ieltsRequired },
                      ].map(({ label, value }) => (
                        <div
                          key={label}
                          className="rounded-xl px-3 py-2 sm:py-2.5 border flex sm:block items-center gap-2 sm:gap-0"
                          style={{ background: '#12233A', borderColor: '#1D3350' }}
                        >
                          <p
                            className="text-[10px] font-bold uppercase tracking-widest sm:mb-1 shrink-0"
                            style={{ color: '#00D6A0' }}
                          >
                            {label}
                          </p>
                          <p className="text-sm font-semibold text-[#F4F8FC]">{value}</p>
                        </div>
                      ))}
                    </div>

                    {/* Program tags */}
                    {uni.programs?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {uni.programs.map((p, j) => (
                          <span
                            key={j}
                            className="text-xs px-2.5 py-1 rounded-full border font-medium"
                            style={{
                              background: '#0F2D2A',
                              borderColor: '#1F7F68',
                              color: '#00D6A0',
                            }}
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}