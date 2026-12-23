'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Check,
  ChevronRight,
  ExternalLink,
  FileText,
  Landmark,
  MessageCircle,
  Plane,
  Search,
  Send,
  Star,
  CalendarDays,
  Zap,
  GraduationCap,
  UserRound,
} from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { type Stats } from '@/lib/stats';
import { statsFromUserDoc, lastSignInIso } from '@/lib/accountStats';
import { loadAcademicProfile, type AcademicProfile } from '@/lib/userProfile';
import OnboardingTour from '@/components/OnboardingTour';

/* ─────────────────────────── Types ─────────────────────────── */

type Generation = { id: string; type: string; university: string; created_at: string };
type Chance = 'High' | 'Medium' | 'Low';
type Match = { name: string; country: string; city: string; admissionChance: Chance; website: string };
type StepState = 'done' | 'current' | 'pending' | 'upcoming';

/* ───────────────── Profile completeness (real data) ─────────────────
   Every check looks at what the student saved in their own profile
   (academic_profiles/{uid}). Nothing here is a fixed number. */

const PROFILE_CHECKS: { label: string; done: (p: AcademicProfile, name: string) => boolean }[] = [
  { label: 'your full name', done: (p, n) => !!(p.fullName?.trim() || n) },
  { label: 'your current degree', done: (p) => !!p.currentDegree?.trim() },
  { label: 'your CGPA or Matric and Intermediate marks', done: (p) => !!p.cgpa?.trim() || (!!p.matric?.trim() && !!p.inter?.trim()) },
  { label: 'your IELTS score', done: (p) => !!p.ielts?.trim() },
  { label: 'your target degree level', done: (p) => !!p.targetLevel?.trim() },
  { label: 'your field of interest', done: (p) => !!p.fieldOfInterest?.trim() },
  { label: 'your preferred country', done: (p) => !!p.preferredCountry?.trim() },
  { label: 'your monthly budget', done: (p) => !!p.budget?.trim() },
  { label: 'your target intake', done: (p) => !!p.intake?.trim() },
  { label: 'your career goals', done: (p) => !!p.careerGoals?.trim() },
];

function readiness(profile: AcademicProfile, name: string) {
  const missing = PROFILE_CHECKS.filter((c) => !c.done(profile, name)).map((c) => c.label);
  const score = Math.round(((PROFILE_CHECKS.length - missing.length) / PROFILE_CHECKS.length) * 100);
  return { score, missing };
}

function readinessCopy(score: number, nextMissing?: string) {
  if (score >= 100) {
    return { title: 'Profile complete', text: 'Your profile is ready. Find universities that fit it.' };
  }
  const title = score >= 70 ? 'Great progress' : score >= 30 ? 'Good progress' : 'Let’s get started';
  return {
    title,
    text: nextMissing
      ? `Add ${nextMissing} to get better university recommendations.`
      : 'Complete your profile to get better university recommendations.',
  };
}

/* ─────────────────────────── Helpers ─────────────────────────── */

const CHANCE_ORDER: Record<Chance, number> = { High: 0, Medium: 1, Low: 2 };

function parseMatches(raw: unknown): Match[] {
  if (!Array.isArray(raw)) return [];
  const out: Match[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const name = typeof r.name === 'string' ? r.name.trim() : '';
    if (!name) continue;
    const chance: Chance =
      r.admissionChance === 'High' || r.admissionChance === 'Low' ? r.admissionChance : 'Medium';
    out.push({
      name,
      country: typeof r.country === 'string' ? r.country.trim() : '',
      city: typeof r.city === 'string' ? r.city.trim() : '',
      admissionChance: chance,
      website: typeof r.website === 'string' ? r.website.trim() : '',
    });
  }
  return out.sort((a, b) => CHANCE_ORDER[a.admissionChance] - CHANCE_ORDER[b.admissionChance]);
}

// A website is only linked when it looks like a real domain
function safeSiteUrl(site: string): string | null {
  const s = site.replace(/^https?:\/\//i, '').replace(/\/$/, '');
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(s) ? `https://${s}` : null;
}

function initials(name: string): string {
  const skip = new Set(['of', 'the', 'and', 'for', 'de', 'university', 'universität', 'universitat']);
  const words = name.split(/[\s-]+/).filter(Boolean);
  const main = words.filter((w) => !skip.has(w.toLowerCase()));
  const pick = (main.length ? main : words).slice(0, 3);
  return pick.map((w) => w.charAt(0).toUpperCase()).join('') || 'U';
}

const LOGO_TINTS = ['#12353F', '#2A2350', '#3A2A1E', '#1B3A2C', '#3B2140', '#1F2F4D'];
function tintFor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return LOGO_TINTS[h % LOGO_TINTS.length];
}

function timeAgo(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const mins = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(iso).toLocaleDateString();
}

const LETTER_LABELS: Record<string, string> = {
  sop: 'SOP',
  lor_academic: 'Academic recommendation letter',
  lor_professional: 'Professional recommendation letter',
  motivation_letter: 'Motivation letter',
  visa_letter: 'Visa letter',
};

function greetingFor(hour: number): string {
  if (hour < 5) return 'Good evening';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const TOOLS = [
  { label: 'Dashboard', href: '/dashboard', kw: 'home overview' },
  { label: 'My Profile', href: '/profile', kw: 'account settings details' },
  { label: 'SOP & Letters', href: '/sop-generator', kw: 'statement of purpose recommendation motivation visa letter lor' },
  { label: 'Profile Analyzer', href: '/profile-analyzer', kw: 'admission chances score evaluate' },
  { label: 'Document Checker', href: '/document-checker', kw: 'documents attestation verification ibcc hec mofa' },
  { label: 'AI Assistant', href: '/chatbot', kw: 'chat chatbot questions' },
  { label: 'History', href: '/sop-history', kw: 'document history past letters' },
  { label: 'Universities', href: '/university-finder', kw: 'university finder search colleges' },
  { label: 'Scholarships', href: '/scholarship-finder', kw: 'funding financial aid' },
  { label: 'Study Abroad Guide', href: '/abroad-guide', kw: 'guide visa countries' },
];

/* ─────────────────────────── Pieces ─────────────────────────── */

function ProgressRing({ score }: { score: number }) {
  const size = 112;
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="db-ring" role="img" aria-label={`Profile ${score} percent complete`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id="db-ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#19F0B8" />
            <stop offset="100%" stopColor="#00B98A" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#17304A" strokeWidth={stroke} />
        <circle
          className="db-ring-arc"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#db-ring-grad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (score / 100) * c}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <strong>{score}%</strong>
    </div>
  );
}

// Decorative skyline: London, Paris, a domed hall, a plane and a glowing globe edge.
function HeroArt() {
  return (
    <svg className="db-hero-art" viewBox="0 0 560 140" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      <defs>
        <radialGradient id="hg-globe" cx="55%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#0E5A73" stopOpacity=".9" />
          <stop offset="55%" stopColor="#0A2E48" stopOpacity=".85" />
          <stop offset="100%" stopColor="#061424" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hg-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0B1B2D" />
          <stop offset="100%" stopColor="#060D19" />
        </linearGradient>
        <linearGradient id="hg-glow" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#00D6A0" stopOpacity="0" />
          <stop offset="100%" stopColor="#00D6A0" stopOpacity=".7" />
        </linearGradient>
      </defs>
      <circle cx="470" cy="270" r="200" fill="url(#hg-globe)" />
      <circle cx="470" cy="270" r="200" fill="none" stroke="#25E3B4" strokeOpacity=".4" strokeWidth="1.5" />
      <circle cx="470" cy="270" r="214" fill="none" stroke="#25E3B4" strokeOpacity=".12" strokeWidth="6" />
      {[[40, 20], [90, 54], [150, 18], [310, 30], [420, 14], [520, 60], [380, 52], [250, 26]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.4 : 0.9} fill="#BFEFFF" opacity=".7" />
      ))}
      <g fill="url(#hg-ground)" stroke="#1B4D63" strokeOpacity=".55" strokeWidth=".8">
        <rect x="6" y="92" width="26" height="40" />
        <rect x="36" y="78" width="22" height="54" />
        <rect x="62" y="100" width="20" height="32" />
        <path d="M92 130V42h16v88Z" />
        <path d="M89 42h22V30H89Z" />
        <path d="M89 30 100 6l11 24Z" />
        <rect x="120" y="96" width="30" height="36" />
        <rect x="154" y="84" width="22" height="48" />
        <path d="M230 12l3 28h5l3 30h6l9 60h-10l-5-22h-22l-5 22h-10l9-60h6l3-30h5Z" />
        <rect x="270" y="98" width="30" height="34" />
        <rect x="304" y="104" width="18" height="28" />
        <rect x="318" y="96" width="64" height="36" />
        <path d="M330 96a20 20 0 0 1 40 0Z" />
        <rect x="347" y="66" width="6" height="12" />
        <rect x="396" y="88" width="24" height="44" />
        <rect x="424" y="100" width="30" height="32" />
        <rect x="458" y="82" width="20" height="50" />
        <rect x="482" y="104" width="40" height="28" />
        <rect x="0" y="128" width="560" height="12" />
      </g>
      <line x1="100" y1="6" x2="100" y2="0" stroke="#1B4D63" strokeWidth="1" />
      <line x1="350" y1="66" x2="350" y2="54" stroke="#1B4D63" strokeWidth="1" />
      <circle cx="100" cy="36" r="4.5" fill="#CFF7EE" opacity=".85" />
      <g fill="#FFD27A" opacity=".75">
        <rect x="97" y="56" width="2" height="3" /><rect x="102" y="70" width="2" height="3" />
        <rect x="329" y="108" width="2" height="4" /><rect x="345" y="108" width="2" height="4" /><rect x="361" y="108" width="2" height="4" />
      </g>
      <path d="M372 76C418 74 452 62 486 50" fill="none" stroke="url(#hg-glow)" strokeWidth="1.5" strokeDasharray="3 5" />
      <g transform="translate(490 52) rotate(-22) scale(.55)" fill="#EAF6FF">
        <path d="M0 0 22-3l8-2 14-13h5l-7 13 12 9-4 2-13-3-9 4 5 12-4 1-9-12-20 3Z" />
      </g>
    </svg>
  );
}

/* ─────────────────────────── Page ─────────────────────────── */

export default function Dashboard() {
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);
  const [stats, setStats] = useState<Stats>({
    sopsGenerated: 0,
    universitiesSearched: 0,
    profilesAnalyzed: 0,
    chatMessages: 0,
    lastActive: '',
  });
  const [recentGenerations, setRecentGenerations] = useState<Generation[]>([]);
  const [monthCount, setMonthCount] = useState(0);
  const [matches, setMatches] = useState<Match[]>([]);
  const [profile, setProfile] = useState<AcademicProfile>({});
  const [displayName, setDisplayName] = useState('');
  const [greeting, setGreeting] = useState('Welcome');
  const [searchText, setSearchText] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  // Daily limits: today's usage for each AI feature
  const [usage, setUsage] = useState<{ label: string; used: number; limit: number }[] | null>(null);

  // Load the page fonts once (same stylesheet the Profile page uses)
  useEffect(() => {
    const href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Bricolage+Grotesque:wght@500;600;700&display=swap';
    if (document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }, []);

  // Greeting depends on the visitor's local time, so it is set after the first render
  useEffect(() => {
    const t = setTimeout(() => setGreeting(greetingFor(new Date().getHours())), 0);
    return () => clearTimeout(t);
  }, []);

  const loadFirestoreData = useCallback(async (
    userId: string,
    lastActive: string,
    authDisplayName: string,
  ) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        const d = userDoc.data();
        const savedName = [d.fullName, d.name, d.displayName]
          .find((value): value is string => typeof value === 'string' && value.trim().length > 0);
        const name = savedName || authDisplayName;
        setDisplayName(name.trim().split(/\s+/)[0] ?? '');
        setStats(statsFromUserDoc(d, lastActive));
        setMatches(parseMatches(d.recent_university_matches));
      } else if (authDisplayName) {
        setDisplayName(authDisplayName.trim().split(/\s+/)[0]);
      }

      try {
        setProfile(await loadAcademicProfile(userId));
      } catch (e) {
        console.warn('Could not load profile:', e);
      }

      const snap = await getDocs(query(collection(db, 'generations'), where('user_id', '==', userId)));
      const all = snap.docs.map((d) => {
        const x = d.data();
        const when: Date | undefined = x.createdAt?.toDate?.();
        return {
          id: d.id,
          type: x.type,
          university: x.university,
          time: when?.getTime() ?? 0,
          created_at: (when ?? new Date()).toISOString(),
        };
      });
      all.sort((a, b) => b.time - a.time);

      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      setMonthCount(all.filter((g) => g.time >= monthStart).length);
      setRecentGenerations(all.slice(0, 4).map(({ id, type, university, created_at }) => ({
        id,
        type,
        university,
        created_at,
      })));
    } catch (e) {
      console.error(e);
    } finally {
      setLoaded(true);
    }
  }, []);

  const loadUsage = useCallback(async (user: User) => {
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/usage', { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return;
      const d = await res.json();
      if (Array.isArray(d.features)) setUsage(d.features);
    } catch (e) {
      console.warn('Could not load daily usage:', e);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        const authName = user.displayName || '';
        if (authName) setDisplayName(authName.trim().split(/\s+/)[0]);
        loadFirestoreData(user.uid, lastSignInIso(user), authName);
        loadUsage(user);
      }
    });
    return () => unsub();
  }, [loadFirestoreData, loadUsage]);

  /* ── Derived, real values ── */
  const { score, missing } = useMemo(() => readiness(profile, displayName), [profile, displayName]);
  const copy = readinessCopy(score, missing[0]);

  const journey = useMemo(() => {
    const doneFlags = [
      score >= 70,
      stats.universitiesSearched > 0,
      stats.sopsGenerated > 0,
      false, // application submissions are not tracked in the app
      false, // admission decisions are not tracked in the app
    ];
    const steps = [
      { label: 'Build Your Profile', icon: UserRound, href: '/profile' },
      { label: 'Find Matching Universities', icon: GraduationCap, href: '/university-finder' },
      { label: 'Prepare Application Documents', icon: FileText, href: '/sop-generator' },
      { label: 'Submit Applications', icon: Send, href: '/university-finder' },
      { label: 'Track Admission Decisions', icon: BarChart3, href: '/profile-analyzer' },
    ];
    const firstOpen = doneFlags.findIndex((f) => !f);
    return steps.map((s, i) => {
      let state: StepState;
      if (i >= 3) state = 'upcoming';
      else if (doneFlags[i]) state = 'done';
      else if (i === firstOpen) state = 'current';
      else state = 'pending';
      return { ...s, state };
    });
  }, [score, stats.universitiesSearched, stats.sopsGenerated]);

  const STATE_LABEL: Record<StepState, string> = {
    done: 'Completed',
    current: 'In progress',
    pending: 'Pending',
    upcoming: 'Upcoming',
  };

  const nudges = useMemo(() => {
    if (!loaded) return [] as { text: string; href: string }[];
    const list: { text: string; href: string }[] = [];
    if (missing.length) list.push({ text: `Add ${missing[0]} to your profile`, href: '/profile' });
    if (stats.universitiesSearched === 0) list.push({ text: 'Search universities that fit your profile', href: '/university-finder' });
    if (stats.profilesAnalyzed === 0) list.push({ text: 'Check your admission chances with the Profile Analyzer', href: '/profile-analyzer' });
    if (stats.sopsGenerated === 0) list.push({ text: 'Write your first SOP or letter', href: '/sop-generator' });
    return list;
  }, [loaded, missing, stats.universitiesSearched, stats.profilesAnalyzed, stats.sopsGenerated]);

  const num = (n: number) => (loaded ? String(n) : '–');

  const metricCards = [
    {
      label: 'SOPs Generated', value: num(stats.sopsGenerated), icon: FileText, color: '#34D399', href: '/sop-generator',
      note: monthCount > 0 ? `+${monthCount} this month` : 'Write a letter', up: monthCount > 0,
    },
    {
      label: 'Universities Searched', value: num(stats.universitiesSearched), icon: Landmark, color: '#2DD4BF', href: '/university-finder',
      note: stats.universitiesSearched > 0 ? 'Explore more' : 'Start searching', up: false,
    },
    {
      label: 'Profiles Analyzed', value: num(stats.profilesAnalyzed), icon: BarChart3, color: '#4ADE80', href: '/profile-analyzer',
      note: stats.profilesAnalyzed > 0 ? 'View insights' : 'Analyze profile', up: false,
    },
    {
      label: 'AI Conversations', value: num(stats.chatMessages), icon: MessageCircle, color: '#A78BFA', href: '/chatbot',
      note: stats.chatMessages > 0 ? 'Continue chat' : 'Start a chat', up: false,
    },
  ];

  const toolHits = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return TOOLS;
    return TOOLS.filter((t) => `${t.label} ${t.kw}`.toLowerCase().includes(q));
  }, [searchText]);

  const topMatches = matches.slice(0, 3);
  const intake = profile.intake?.trim();

  return (
    <>
      <OnboardingTour />
      <div className="db">
        {/* ───────── Top bar ───────── */}
        <header className="db-topbar">
          <div
            className="db-search"
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSearchOpen(false); }}
          >
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={searchText}
              placeholder="Search universities, tools..."
              aria-label="Search tools"
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => { setSearchText(e.target.value); setSearchOpen(true); }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setSearchOpen(false);
                if (e.key === 'Enter') {
                  if (toolHits[0]) router.push(toolHits[0].href);
                  else if (searchText.trim()) router.push('/university-finder');
                }
              }}
            />
            {searchOpen && (
              <ul className="db-pop db-search-pop">
                {toolHits.length === 0 ? (
                  <li className="db-pop-empty">No tools match. Press Enter to search universities.</li>
                ) : toolHits.map((t) => (
                  <li key={t.href}>
                    <Link href={t.href}>{t.label}<ChevronRight size={13} /></Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="db-topbar-actions">
            <div
              className="db-bell-wrap"
              onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setBellOpen(false); }}
            >
              <button
                className="db-icon-btn"
                aria-label={nudges.length ? `Notifications, ${nudges.length} new` : 'Notifications'}
                aria-expanded={bellOpen}
                onClick={() => setBellOpen((v) => !v)}
              >
                <Bell size={18} />
                {nudges.length > 0 && <span className="db-bell-dot" />}
              </button>
              {bellOpen && (
                <div className="db-pop db-bell-pop">
                  <p className="db-pop-title">Next steps for you</p>
                  {nudges.length === 0 ? (
                    <p className="db-pop-empty">You’re all caught up.</p>
                  ) : (
                    <ul>
                      {nudges.map((n) => (
                        <li key={n.text}><Link href={n.href}>{n.text}<ChevronRight size={13} /></Link></li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
            <Link href="/profile" className="db-account" aria-label="Open profile">
              <span className="db-avatar">{(displayName || 'U').charAt(0).toUpperCase()}</span>
              <span className="db-account-name">{displayName || 'My account'}</span>
              <ChevronRight size={14} />
            </Link>
          </div>
        </header>

        <main className="db-main">
          {/* ───────── Hero ───────── */}
          <section className="db-hero">
            <div className="db-hero-copy">
              <span className="db-beta-tag" title="This app is in beta. Some things may change or break.">Beta Launch</span>
              <h1>
                {greeting}{displayName ? <>, <span>{displayName}</span></> : null} <span className="db-wave" aria-hidden="true">👋</span>
              </h1>
              <p>Your journey to studying abroad starts here.</p>
              {usage && (() => {
                // Name the feature closest to its limit, only once it is running low
                const low = usage
                  .filter((f) => f.limit - f.used <= Math.ceil(f.limit * 0.15))
                  .sort((a, b) => (a.limit - a.used) / a.limit - (b.limit - b.used) / b.limit)[0];
                return (
                  <p className={`db-usage${low ? ' low' : ''}`} title="Daily limits reset at midnight (Pakistan time).">
                    <Zap size={13} aria-hidden="true" />
                    <span>
                      {low
                        ? <><strong>{Math.max(low.limit - low.used, 0)}</strong> of {low.limit} {low.label} left today. </>
                        : <>Fair daily limits apply. </>}
                      <Link href="/profile">See today’s usage</Link>
                    </span>
                  </p>
                );
              })()}
            </div>
            <HeroArt />
          </section>

          {/* ───────── Readiness + metrics ───────── */}
          <div className="db-overview">
            <section className="db-card db-readiness">
              <h2>Your Application Readiness</h2>
              <div className="db-readiness-body">
                <ProgressRing score={loaded ? score : 0} />
                <div className="db-readiness-copy">
                  <strong>{loaded ? copy.title : 'Loading…'}</strong>
                  <p>{loaded ? copy.text : 'Checking your profile.'}</p>
                  {loaded && (
                    <Link href={score >= 100 ? '/university-finder' : '/profile'} className="db-pill">
                      {score >= 100 ? 'Find Universities' : 'Complete Profile'} <ArrowRight size={14} />
                    </Link>
                  )}
                </div>
              </div>
            </section>

            <section className="db-metrics" aria-label="Your activity">
              {metricCards.map((m) => {
                const Icon = m.icon;
                return (
                  <Link href={m.href} className="db-card db-metric" key={m.label}>
                    <div className="db-metric-top">
                      <span className="db-metric-icon" style={{ color: m.color, background: `${m.color}1F` }}>
                        <Icon size={20} />
                      </span>
                      <ChevronRight size={16} />
                    </div>
                    <strong>{m.value}</strong>
                    <span className="db-metric-label">{m.label}</span>
                    <span className={`db-metric-note ${m.up ? 'up' : ''}`}>
                      {m.up ? '↑ ' : ''}{m.note}{!m.up && <ArrowRight size={12} />}
                    </span>
                  </Link>
                );
              })}
            </section>
          </div>

          {/* ───────── Journey ───────── */}
          <section className="db-card db-journey">
            <div className="db-journey-head">
              <span className="db-journey-icon"><Plane size={18} /></span>
              <div>
                <h2>Your Study Abroad Journey</h2>
                <p>Track your progress from profile creation to admission.</p>
              </div>
              <Link href="/university-finder" className="db-outline-btn">
                View Full Journey <ArrowRight size={14} />
              </Link>
            </div>
            <ol className="db-steps">
              {journey.map((s, i) => {
                const Icon = s.icon;
                return (
                  <li key={s.label} className={`db-step ${s.state}`}>
                    {i < journey.length - 1 && <span className={`db-step-line ${s.state === 'done' ? 'on' : ''}`} />}
                    <Link href={s.href}>
                      <span className="db-step-dot">
                        {s.state === 'done' ? <Check size={18} strokeWidth={3} /> : <Icon size={17} />}
                      </span>
                      <strong><span className="db-step-no">{i + 1}</span>{s.label}</strong>
                      <small>{STATE_LABEL[s.state]}</small>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* ───────── Lower panels ───────── */}
          <div className="db-lower">
            {/* Recommended matches */}
            <section className="db-card db-panel">
              <div className="db-panel-head">
                <h2><Star size={16} className="gold" fill="currentColor" /> Recommended University Matches</h2>
                <Link href="/university-finder">View All <ChevronRight size={13} /></Link>
              </div>
              {topMatches.length === 0 ? (
                <div className="db-empty">
                  <Landmark size={22} />
                  <p>{loaded ? 'Run a university search and your best matches will appear here.' : 'Loading your matches…'}</p>
                  {loaded && <Link href="/university-finder" className="db-pill small">Find Universities <ArrowRight size={13} /></Link>}
                </div>
              ) : (
                <div className="db-unis">
                  {topMatches.map((u) => (
                    <Link href="/university-finder" className="db-uni" key={u.name}>
                      <span className="db-uni-logo" style={{ background: tintFor(u.name) }}>{initials(u.name)}</span>
                      <strong title={u.name}>{u.name}</strong>
                      <span className="db-uni-country">{[u.city, u.country].filter(Boolean).join(', ')}</span>
                      <span className={`db-chance ${u.admissionChance.toLowerCase()}`}>{u.admissionChance} fit</span>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* Deadlines */}
            <section className="db-card db-panel">
              <div className="db-panel-head">
                <h2><CalendarDays size={16} /> Application Deadlines</h2>
                <Link href="/university-finder">View All <ChevronRight size={13} /></Link>
              </div>
              {topMatches.length === 0 ? (
                <div className="db-empty">
                  <CalendarDays size={22} />
                  <p>{loaded ? 'Once you have matches, check each university’s official deadline here.' : 'Loading…'}</p>
                </div>
              ) : (
                <ul className="db-rows">
                  {topMatches.map((u) => {
                    const url = safeSiteUrl(u.website);
                    return (
                      <li className="db-row" key={u.name}>
                        <span className="db-dot" />
                        <div>
                          <strong title={u.name}>{u.name}</strong>
                          <small>{intake ? `Target intake: ${intake}` : 'Set your target intake in your profile'}</small>
                        </div>
                        {url ? (
                          <a className="db-badge" href={url} target="_blank" rel="noopener noreferrer">
                            Check deadline <ExternalLink size={11} />
                          </a>
                        ) : (
                          <span className="db-badge muted">Check site</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Recent activity */}
            <section className="db-card db-panel">
              <div className="db-panel-head">
                <h2><Zap size={16} className="gold" /> Recent Activity</h2>
                <Link href="/sop-history">View All <ChevronRight size={13} /></Link>
              </div>
              {recentGenerations.length === 0 ? (
                <div className="db-empty">
                  <FileText size={22} />
                  <p>{loaded ? 'No documents yet. Write your first SOP or letter.' : 'Loading your activity…'}</p>
                  {loaded && <Link href="/sop-generator" className="db-pill small">Write a Letter <ArrowRight size={13} /></Link>}
                </div>
              ) : (
                <ul className="db-rows">
                  {recentGenerations.map((g) => (
                    <li key={g.id}>
                      <Link href="/sop-history" className="db-row">
                        <span className="db-act-icon"><FileText size={16} /></span>
                        <div>
                          <strong>{(LETTER_LABELS[g.type] ?? 'Document')} generated</strong>
                          <small>{g.university ? `${g.university} · ` : ''}{timeAgo(g.created_at)}</small>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </main>
      </div>

      <style>{`
        .db {
          --bg: #060D19; --card: #0E1A2B; --card-2: #12233A; --line: #1D3350;
          --ink: #F4F8FC; --soft: #A9B8CC; --mute: #7488A3; --mint: #00D6A0; --gold: #FBBF24;
          min-height: 100vh; background: var(--bg); color: var(--ink);
          font-family: 'Nunito', system-ui, sans-serif;
          -webkit-font-smoothing: antialiased;
        }
        .db a { color: inherit; text-decoration: none; }
        .db h1, .db h2, .db p, .db ul, .db ol { margin: 0; padding: 0; }
        .db ul, .db ol { list-style: none; }
        .db :focus-visible { outline: 2px solid var(--mint); outline-offset: 2px; border-radius: 8px; }

        /* top bar */
        .db-topbar {
          height: 68px; display: flex; align-items: center; justify-content: space-between; gap: 16px;
          padding: 0 24px; border-bottom: 1px solid var(--line); background: #091321;
        }
        .db-search {
          position: relative; flex: 1; max-width: 460px; height: 40px; display: flex; align-items: center; gap: 10px;
          padding: 0 14px; border: 1px solid var(--line); border-radius: 12px; background: var(--card); color: var(--mute);
        }
        .db-search input {
          flex: 1; min-width: 0; height: 100%; border: 0; outline: 0; background: transparent;
          color: var(--ink) !important; -webkit-text-fill-color: var(--ink) !important; caret-color: var(--mint);
          font: inherit; font-size: 13px;
        }
        .db-search input::placeholder { color: var(--mute) !important; -webkit-text-fill-color: var(--mute) !important; }
        .db-search:focus-within { border-color: #2A6B63; }
        .db-pop {
          position: absolute; z-index: 30; top: calc(100% + 8px); left: 0; right: 0;
          background: #0C1828; border: 1px solid var(--line); border-radius: 12px; padding: 6px;
          box-shadow: 0 18px 40px rgba(0,0,0,.45);
        }
        .db-pop li a {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding: 9px 10px; border-radius: 8px; font-size: 13px; font-weight: 700; color: var(--soft);
        }
        .db-pop li a:hover, .db-pop li a:focus-visible { background: var(--card-2); color: var(--ink); }
        .db-pop-empty { padding: 10px; font-size: 12px; color: var(--mute); }
        .db-pop-title { padding: 8px 10px 4px; font-size: 11px; font-weight: 800; color: var(--mute); }
        .db-topbar-actions { display: flex; align-items: center; gap: 10px; }
        .db-beta-tag {
          display: inline-flex; align-items: center; gap: 7px; height: 24px; padding: 0 12px; margin-bottom: 10px;
          border-radius: 999px; border: 1px solid rgba(251,191,36,.45); background: rgba(251,191,36,.12);
          color: var(--gold); font-size: 11px; font-weight: 900; letter-spacing: .09em; text-transform: uppercase;
        }
        .db-beta-tag::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: var(--gold); }
        .db .db-usage {
          margin-top: 10px; display: inline-flex; align-items: center; gap: 7px; padding: 5px 11px;
          border: 1px solid var(--line); border-radius: 999px; background: var(--card); font-size: 12px; color: var(--soft);
        }
        .db .db-usage strong { color: var(--ink); font-weight: 900; }
        .db .db-usage.low { border-color: rgba(251,191,36,.45); }
        .db .db-usage.low strong { color: var(--gold); }
        .db-bell-wrap { position: relative; }
        .db-bell-pop { left: auto; right: 0; width: 300px; }
        .db-icon-btn {
          width: 40px; height: 40px; position: relative; display: grid; place-items: center;
          border: 0; border-radius: 50%; background: transparent; color: var(--soft); cursor: pointer;
        }
        .db-icon-btn:hover { background: var(--card); color: var(--ink); }
        .db-bell-dot {
          position: absolute; top: 8px; right: 9px; width: 9px; height: 9px; border-radius: 50%;
          background: #EF4444; box-shadow: 0 0 0 2px #091321;
        }
        .db-account { display: flex; align-items: center; gap: 9px; padding: 4px 6px; border-radius: 999px; color: var(--soft); }
        .db-account:hover { background: var(--card); }
        .db-avatar {
          width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%;
          background: #8B7CF6; color: #fff; font-size: 13px; font-weight: 900;
        }
        .db-account-name { font-size: 13px; font-weight: 800; color: var(--ink); }

        .db-main { max-width: 1280px; margin: 0 auto; padding: 0 24px 32px; }

        /* hero */
        .db-hero { position: relative; min-height: 132px; display: flex; align-items: center; overflow: hidden; }
        .db-hero-copy { position: relative; z-index: 2; padding: 22px 0 14px; }
        .db-hero h1 { font-family: 'Bricolage Grotesque', 'Nunito', sans-serif; font-size: 30px; line-height: 1.15; letter-spacing: -.02em; }
        .db-hero h1 > span:first-of-type:not(.db-wave) { color: var(--mint); }
        .db-hero p { margin-top: 6px; font-size: 14px; color: var(--soft); }
        .db-hero-art {
          position: absolute; right: 0; bottom: 0; height: 100%; width: min(62%, 640px);
          -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 38%);
          mask-image: linear-gradient(90deg, transparent 0%, #000 38%);
        }

        /* cards */
        .db-card { background: var(--card); border: 1px solid var(--line); border-radius: 16px; }

        .db-overview { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 14px; margin-top: 6px; }
        .db-readiness { padding: 18px 20px; background: linear-gradient(135deg, #0F2433 0%, #0E1A2B 70%); }
        .db-readiness h2 { font-size: 15px; font-weight: 800; }
        .db-readiness-body { display: flex; align-items: center; gap: 18px; margin-top: 12px; }
        .db-ring { position: relative; width: 112px; height: 112px; flex-shrink: 0; filter: drop-shadow(0 0 10px rgba(0,214,160,.25)); }
        .db-ring strong { position: absolute; inset: 0; display: grid; place-items: center; font-size: 24px; font-weight: 900; }
        .db-ring-arc { transition: stroke-dashoffset .8s ease; }
        .db-readiness-copy strong { display: block; color: var(--mint); font-size: 16px; font-weight: 900; }
        .db-readiness-copy p { margin: 5px 0 12px; font-size: 12.5px; line-height: 1.45; color: var(--soft); max-width: 230px; }
        .db-pill {
          display: inline-flex; align-items: center; gap: 7px; height: 34px; padding: 0 16px; border-radius: 999px;
          background: var(--mint); color: #03150F !important; font-size: 12.5px; font-weight: 900;
        }
        .db-pill.small { height: 30px; padding: 0 13px; font-size: 12px; }
        .db-pill:hover { filter: brightness(1.08); }

        .db-metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
        .db-metric { padding: 16px; display: flex; flex-direction: column; transition: border-color .15s, background .15s; }
        .db-metric:hover { border-color: #2A6B63; background: var(--card-2); }
        .db-metric-top { display: flex; align-items: center; justify-content: space-between; color: var(--mute); }
        .db-metric-icon { width: 42px; height: 42px; display: grid; place-items: center; border-radius: 11px; }
        .db-metric > strong { margin-top: 12px; font-size: 32px; line-height: 1; font-weight: 900; }
        .db-metric-label { margin-top: 7px; font-size: 13px; color: var(--soft); font-weight: 700; }
        .db-metric-note { margin-top: auto; padding-top: 10px; display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 800; color: var(--mint); }
        .db-metric-note.up { color: #34D399; }

        /* journey */
        .db-journey { margin-top: 14px; padding: 16px 20px 18px; }
        .db-journey-head { display: flex; align-items: center; gap: 12px; }
        .db-journey-icon { width: 36px; height: 36px; display: grid; place-items: center; border-radius: 50%; background: #0F3A33; color: var(--mint); }
        .db-journey-head h2 { font-size: 15px; font-weight: 800; }
        .db-journey-head p { margin-top: 3px; font-size: 12px; color: var(--soft); }
        .db-outline-btn {
          margin-left: auto; display: inline-flex; align-items: center; gap: 7px; height: 34px; padding: 0 14px;
          border: 1px solid #1F7F68; border-radius: 10px; color: var(--mint) !important; font-size: 12.5px; font-weight: 800;
        }
        .db-outline-btn:hover { background: #0F2D2A; }
        .db-steps { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); margin-top: 18px; }
        .db-step { position: relative; }
        .db-step a { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 0; padding: 0 6px; }
        .db-step-dot {
          position: relative; z-index: 1; width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%;
          border: 2px solid var(--line); background: var(--card); color: var(--mute);
        }
        .db-step.done .db-step-dot { background: var(--mint); border-color: var(--mint); color: #03150F; }
        .db-step.current .db-step-dot { border-color: var(--mint); color: var(--mint); background: #0C2A2A; box-shadow: 0 0 0 5px rgba(0,214,160,.14); }
        .db-step-line { position: absolute; top: 21px; left: calc(50% + 28px); width: calc(100% - 56px); border-top: 2px dashed var(--line); }
        .db-step-line.on { border-top: 2px solid var(--mint); }
        .db-step strong { margin-top: 10px; font-size: 12.5px; font-weight: 800; line-height: 1.3; }
        .db-step-no { margin-right: 5px; color: var(--mute); font-weight: 800; }
        .db-step small { margin-top: 3px; font-size: 11.5px; font-weight: 700; color: var(--mute); }
        .db-step.done small, .db-step.current small { color: var(--mint); }

        /* lower */
        .db-lower { display: grid; grid-template-columns: 1.35fr 1fr 1fr; gap: 14px; margin-top: 14px; }
        .db-panel { min-height: 232px; overflow: hidden; display: flex; flex-direction: column; }
        .db-panel-head {
          min-height: 50px; display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding: 0 16px; border-bottom: 1px solid var(--line);
        }
        .db-panel-head h2 { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 800; }
        .db-panel-head h2 svg { color: var(--mint); }
        .db-panel-head h2 .gold { color: var(--gold); }
        .db-panel-head > a { display: inline-flex; align-items: center; font-size: 12px; font-weight: 800; color: var(--mint); white-space: nowrap; }

        .db-unis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; padding: 14px; }
        .db-uni {
          min-width: 0; display: flex; flex-direction: column; align-items: center; text-align: center;
          padding: 14px 8px; border: 1px solid var(--line); border-radius: 12px; background: var(--card-2);
        }
        .db-uni:hover { border-color: #2A6B63; }
        .db-uni-logo { width: 48px; height: 48px; display: grid; place-items: center; border-radius: 12px; font-size: 14px; font-weight: 900; letter-spacing: .02em; }
        .db-uni strong {
          width: 100%; margin-top: 10px; font-size: 12.5px; line-height: 1.3;
          display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
        }
        .db-uni-country { margin-top: 5px; font-size: 11.5px; color: var(--soft); }
        .db-chance { margin-top: 9px; padding: 4px 12px; border-radius: 999px; font-size: 11.5px; font-weight: 800; }
        .db-chance.high { background: #0F3A33; color: #34E0B1; }
        .db-chance.medium { background: #3A3016; color: var(--gold); }
        .db-chance.low { background: #3B1D24; color: #FB7185; }

        .db-rows { padding: 4px 16px 8px; flex: 1; }
        .db-row { min-height: 54px; display: flex; align-items: center; gap: 11px; border-bottom: 1px solid var(--line); }
        li:last-child > .db-row, .db-rows > .db-row:last-child { border-bottom: 0; }
        .db-rows > li.db-row:last-child { border-bottom: 0; }
        .db-row > div { min-width: 0; flex: 1; display: flex; flex-direction: column; }
        .db-row strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 800; }
        .db-row small { margin-top: 3px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11.5px; color: var(--soft); }
        .db-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--mint); box-shadow: 0 0 0 4px rgba(0,214,160,.15); flex-shrink: 0; }
        .db-badge {
          flex-shrink: 0; display: inline-flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 8px;
          background: #0F2D2A; color: var(--mint) !important; font-size: 11.5px; font-weight: 800;
        }
        .db-badge:hover { background: #12403A; }
        .db-badge.muted { background: var(--card-2); color: var(--mute) !important; }
        .db-act-icon { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 9px; background: #0F3A33; color: var(--mint); flex-shrink: 0; }

        .db-empty {
          flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
          padding: 20px; text-align: center; color: var(--mute);
        }
        .db-empty p { max-width: 260px; font-size: 12.5px; line-height: 1.5; color: var(--soft); }

        /* responsive */
        @media (max-width: 1180px) {
          .db-overview { grid-template-columns: 1fr; }
          .db-lower { grid-template-columns: 1fr 1fr; }
          .db-lower > :first-child { grid-column: 1 / -1; }
        }
        @media (max-width: 1023px) {
          .db { padding-top: 56px; }
          .db-main { padding-inline: 16px; }
          .db-topbar { padding: 0 16px; }
        }
        @media (max-width: 760px) {
          .db-account-name { display: none; }
          .db-hero { min-height: 104px; }
          .db-hero h1 { font-size: 24px; }
          .db-hero-art { opacity: .35; width: 100%; }
          .db-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
          .db-readiness-body { flex-direction: column; align-items: flex-start; }
          .db-journey-head { flex-wrap: wrap; }
          .db-outline-btn { margin-left: 0; }
          .db-steps { overflow-x: auto; grid-template-columns: repeat(5, 150px); padding-bottom: 4px; }
          .db-lower { grid-template-columns: 1fr; }
          .db-unis { grid-template-columns: repeat(3, minmax(130px, 1fr)); overflow-x: auto; }
        }
        @media (prefers-reduced-motion: reduce) {
          .db-ring-arc, .db-metric { transition: none; }
        }
      `}</style>
    </>
  );
}
