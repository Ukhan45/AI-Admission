'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { type Stats } from '@/lib/stats';
import { statsFromUserDoc, lastSignInIso } from '@/lib/accountStats';
import AcademicProfileCard from '@/components/AcademicProfileCard';
import PrivacyDataCard from '@/components/PrivacyDataCard';


type Generation    = { id: string; type: string; university: string | null; created_at: string };

const T = {
  bg:         '#060D19',
  card:       '#0E1A2B',
  tile:       '#12233A',
  border:     '#1D3350',
  teal:       '#00D6A0',
  tealDark:   '#F4F8FC',   // headings
  tealDeep:   '#0F2433',
  tealLight:  '#0F2D2A',   // mint-tinted chips and icon circles
  amber:      '#FBBF24',
  amberLight: '#3A3016',
  muted:      '#7488A3',
  text:       '#F4F8FC',
  textSub:    '#A9B8CC',
  red:        '#FB7185',
  redBg:      '#2A1219',
  redBorder:  '#5B2230',
  fontBase:   "'Nunito', sans-serif",
  fontHead:   "'Bricolage Grotesque', sans-serif",
};

function formatLastActive(iso: string) {
  if (!iso) return 'No activity yet';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function profileScore(stats: Stats) {
  let score = 0;
  if (stats.sopsGenerated > 0)        score += 30;
  if (stats.universitiesSearched > 0) score += 25;
  if (stats.profilesAnalyzed > 0)     score += 30;
  if (stats.chatMessages > 2)         score += 15;
  return score;
}

function RadialProgress({ score }: { score: number }) {
  const r = 54, circ = 2 * Math.PI * r;
  const off = circ - (score / 100) * circ;
  return (
    <svg width="130" height="130" viewBox="0 0 140 140">
      <circle cx="70" cy="70" r={r} fill="none" stroke="#17304A" strokeWidth="10" />
      <circle cx="70" cy="70" r={r} fill="none" stroke="#00D6A0" strokeWidth="10"
        strokeDasharray={circ} strokeDashoffset={off} strokeLinecap="round"
        transform="rotate(-90 70 70)" style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(.4,0,.2,1)' }} />
      <text x="70" y="65" textAnchor="middle" fill="white" fontSize="26" fontWeight="800">{score}</text>
      <text x="70" y="82" textAnchor="middle" fill="#A9B8CC" fontSize="11">out of 100</text>
    </svg>
  );
}

function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ background: T.card, borderRadius: 16, border: `1px solid ${T.border}`, boxShadow: 'none', overflow: 'hidden', ...style }}>
      {children}
    </div>
  );
}

function CardHeader({ label, title, right }: { label: string; title?: string; right?: React.ReactNode }) {
  return (
    <div style={{ padding: '18px 24px', borderBottom: `1px solid ${T.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div>
        <p style={{ fontFamily: T.fontBase, fontSize: 11, fontWeight: 800, color: T.teal, textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 3px' }}>{label}</p>
        {title && <h3 style={{ fontFamily: T.fontHead, fontSize: 17, fontWeight: 700, color: T.tealDark, margin: 0 }}>{title}</h3>}
      </div>
      {right}
    </div>
  );
}

type FeatureUsage = { key: string; label: string; used: number; limit: number };

const USAGE_EMOJI: Record<string, string> = {
  chat: '💬', sop: '📝', analyzer: '📊', universities: '🎓', scholarships: '💰', doc_analyze: '📎', doc_review: '📄',
};

function UsageCount({ label, emoji, used, limit }: {
  label: string; emoji: string; used: number; limit: number;
}) {
  return (
    <div style={{ background: T.tile, border: `1px solid ${T.border}`, borderRadius: 12, padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
      <span style={{ fontFamily: T.fontBase, fontSize: 13, fontWeight: 600, color: T.textSub, display: 'flex', alignItems: 'center', gap: 7 }}>
        <span>{emoji}</span>{label.charAt(0).toUpperCase() + label.slice(1)}
      </span>
      <span style={{ fontSize: 12, fontWeight: 800, fontFamily: T.fontBase, color: used >= limit ? T.amber : T.teal }}>
        {used} used today of {limit}
      </span>
      <div aria-hidden="true" style={{ width: '100%', height: 6, borderRadius: 99, background: T.border, overflow: 'hidden' }}>
        <div className="ux-bar" style={{ width: `${Math.min((used / limit) * 100, 100)}%`, height: '100%', background: used >= limit ? T.amber : T.teal }} />
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const [stats,   setStats]   = useState<Stats>({ sopsGenerated: 0, universitiesSearched: 0, profilesAnalyzed: 0, chatMessages: 0, lastActive: '' });
  const [usage,   setUsage]   = useState<FeatureUsage[] | null | 'error'>(null);
  const [recent,  setRecent]  = useState<Generation[]>([]);
  const [email,   setEmail]   = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Bricolage+Grotesque:wght@500;600;700&display=swap';
    document.head.appendChild(link);
    // Numbers come from the signed-in account itself (not from the browser)
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) { setEmail(user.email ?? null); loadProfile(user.uid, lastSignInIso(user)); loadUsage(user); }
      else setLoading(false);
    });
    return () => unsub();
  }, []);

  const loadUsage = async (user: User) => {
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/usage', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.features)) throw new Error('usage');
      setUsage(data.features);
    } catch { setUsage('error'); }
  };

  const loadProfile = async (userId: string, lastActive: string) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        const d = userDoc.data();
        setStats(statsFromUserDoc(d, lastActive));
      }
      // No orderBy: it would need a Firestore composite index and fail without one.
      // We sort in the browser instead.
      const snap = await getDocs(query(collection(db, 'generations'), where('user_id', '==', userId)));
      const all = snap.docs.map((g) => {
        const d = g.data();
        const when: Date | undefined = d.createdAt?.toDate?.();
        return { id: g.id, type: d.type, university: d.university || null, time: when?.getTime() ?? 0, created_at: (when ?? new Date()).toISOString() };
      });
      all.sort((a, b) => b.time - a.time);
      const gens: Generation[] = all.slice(0, 5).map(({ id, type, university, created_at }) => ({ id, type, university, created_at }));
      setRecent(gens);
    } catch { setError('Unable to load profile. Please refresh.'); }
    finally  { setLoading(false); }
  };

  const score      = profileScore(stats);
  const lastActive = stats.lastActive ? formatLastActive(stats.lastActive) : 'No activity yet';
  const genTypeLabel = (t: string) =>
    t === 'sop' ? 'SOP Generation' : t === 'cv' ? 'CV Generation' : t === 'lor' ? 'LOR Generation' : 'Generation';

  const s: React.CSSProperties = { fontFamily: T.fontBase };

  return (
    <div className="pf" style={{ minHeight: '100vh', background: T.bg, ...s }}>

      {/* ── PAGE HEADER ── */}
      <div style={{ background: '#091321', borderBottom: `1px solid ${T.border}`, padding: '20px 24px' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: T.tealLight, borderRadius: 50, padding: '4px 12px', marginBottom: 8 }}>
              <span style={{ color: T.amber, fontSize: 14 }}>◉</span>
              <span style={{ fontSize: 11, fontWeight: 800, color: T.teal, letterSpacing: '0.07em', textTransform: 'uppercase' }}>Account</span>
            </div>
            <h1 style={{ fontFamily: T.fontHead, fontSize: 24, fontWeight: 700, color: T.tealDark, margin: '0 0 4px' }}>My Profile</h1>
            <p style={{ fontSize: 13, color: T.muted, fontWeight: 600, margin: 0 }}>Your account, free access, and activity in one place.</p>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <Link href="/dashboard" style={{ border: `1px solid ${T.border}`, color: T.textSub, fontWeight: 700, fontSize: 14, padding: '10px 18px', borderRadius: 50, textDecoration: 'none', background: T.card, transition: 'border-color 0.15s, color 0.15s', whiteSpace: 'nowrap' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#2A6B63'; e.currentTarget.style.color = T.teal; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.textSub; }}
            >Dashboard</Link>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '20px 24px 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>

        {/* ── LOADING ── */}
        {loading && (
          <Card>
            <div style={{ padding: 48, textAlign: 'center', color: T.muted, fontSize: 14, fontWeight: 600 }}>Loading profile…</div>
          </Card>
        )}

        {/* ── NOT SIGNED IN ── */}
        {!loading && !email && (
          <Card>
            <div style={{ padding: '56px 24px', textAlign: 'center' }}>
              <div style={{ width: 72, height: 72, borderRadius: '50%', background: T.tealLight, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, margin: '0 auto 16px' }}>👤</div>
              <h2 style={{ fontFamily: T.fontHead, fontSize: 22, fontWeight: 700, color: T.tealDark, margin: '0 0 8px' }}>Please sign in to view your profile</h2>
              <p style={{ fontSize: 14, color: T.muted, marginBottom: 28 }}>You need to be logged in to manage your account.</p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
                <Link href="/login" style={{ background: T.teal, color: '#03150F', fontWeight: 800, fontSize: 14, padding: '11px 24px', borderRadius: 999, textDecoration: 'none' }}>Sign In</Link>
                <Link href="/signup" style={{ border: `1px solid ${T.border}`, color: T.textSub, fontWeight: 700, fontSize: 14, padding: '11px 22px', borderRadius: 999, textDecoration: 'none' }}>Sign Up</Link>
              </div>
            </div>
          </Card>
        )}

        {/* ── MAIN CONTENT ── */}
        {!loading && email && (
          <>
            {error && (
              <div style={{ background: T.redBg, border: `1px solid ${T.redBorder}`, color: T.red, fontSize: 13, fontWeight: 600, borderRadius: 14, padding: '12px 18px', display: 'flex', alignItems: 'center', gap: 8 }}>
                ⚠️ {error}
              </div>
            )}

            {/* ── ROW 1: Account info + Profile Score ── */}
            {/* Stacks on mobile, side-by-side on sm+ */}
            <div className="profile-row1" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 18 }}>

              {/* Account card */}
              <Card>
                <CardHeader label="Account Info" />
                <div style={{ padding: 24 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                    <div style={{ width: 62, height: 62, borderRadius: '50%', flexShrink: 0, background: '#8B7CF6', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 24, fontWeight: 800, fontFamily: T.fontHead }}>
                      {email.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontFamily: T.fontHead, fontSize: 15, fontWeight: 700, color: T.tealDark, margin: '0 0 6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{email}</p>
                      <span style={{ display: 'inline-flex', alignItems: 'center', fontSize: 11, fontWeight: 800, padding: '4px 12px', borderRadius: 50, background: T.tealLight, color: T.teal, border: `1px solid #1F7F68` }}>
                        Free Account
                      </span>
                    </div>
                  </div>
                  {/* Info grid — 1 col on mobile, 2 col on sm+ */}
                  <div className="info-grid" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12 }}>
                    {[
                      { label: 'Access', value: 'Free during beta', sub: 'Fair daily limits apply.' },
                      { label: 'Last Active',  value: lastActive, sub: 'Based on your last sign-in.' },
                    ].map(({ label, value, sub }) => (
                      <div key={label} style={{ background: T.tile, border: `1px solid ${T.border}`, borderRadius: 12, padding: 16 }}>
                        <p style={{ fontSize: 10, fontWeight: 800, color: T.teal, textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 6px' }}>{label}</p>
                        <p style={{ fontFamily: T.fontHead, fontSize: 14, fontWeight: 700, color: T.tealDark, margin: '0 0 4px' }}>{value}</p>
                        <p style={{ fontSize: 11, color: T.muted, margin: 0 }}>{sub}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>

              {/* Profile Score card */}
              <div style={{ borderRadius: 16, overflow: 'hidden', position: 'relative', minHeight: 220, border: `1px solid ${T.border}`, background: `linear-gradient(145deg, ${T.tealDeep} 0%, ${T.card} 75%)`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                <div style={{ position: 'absolute', top: -30, right: -30, width: 130, height: 130, borderRadius: '50%', background: 'rgba(251,191,36,0.10)' }} />
                <div style={{ position: 'absolute', bottom: -20, left: -20, width: 90, height: 90, borderRadius: '50%', background: 'rgba(0,214,160,0.08)' }} />
                <div style={{ position: 'absolute', top: 16, left: 16 }}>
                  <span style={{ background: T.amber, color: '#3A2A00', fontSize: 10, fontWeight: 800, padding: '4px 12px', borderRadius: 50, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Profile Score</span>
                </div>
                <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '56px 20px 24px' }}>
                  <RadialProgress score={score} />
                  <p style={{ color: '#7FE9CF', fontSize: 13, fontWeight: 600, marginTop: 12, lineHeight: 1.5 }}>
                    {score === 0  && 'Use tools to build your score'}
                    {score > 0  && score < 50  && 'Good start! Keep exploring 👍'}
                    {score >= 50 && score < 85 && 'Great progress! Keep going 🚀'}
                    {score >= 85 && 'Excellent — strong profile ✅'}
                  </p>
                </div>
              </div>
            </div>

            {/* ── Saved academic & work profile (used by every tool) ── */}
            <AcademicProfileCard />

            {/* ── Privacy & your data: download or delete your data ── */}
            <PrivacyDataCard />

            {/* ── ROW 2: Usage + Recent Activity ── */}
            {/* Stacks on mobile, side-by-side on sm+ */}
            <div className="profile-row2" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 18 }}>

              {/* Usage */}
              <Card>
                <CardHeader label="Free access" title="Today&apos;s Usage" />
                <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {Array.isArray(usage) ? usage.map((f) => (
                    <UsageCount key={f.key} label={f.label} emoji={USAGE_EMOJI[f.key] ?? '✨'} used={f.used} limit={f.limit} />
                  )) : (
                    <p style={{ fontSize: 13, color: T.muted, margin: 0 }}>{usage === 'error' ? 'Could not load today’s usage. Please refresh.' : 'Loading usage…'}</p>
                  )}
                  <p style={{ fontSize: 11, color: T.muted, margin: 0 }}>Fair daily limits apply. They reset at midnight (Pakistan time).</p>
                </div>
              </Card>

              {/* Recent Activity */}
              <Card>
                <CardHeader label="History" title="Recent Activity" />
                {recent.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '48px 24px' }}>
                    <div style={{ width: 56, height: 56, borderRadius: '50%', background: T.tealLight, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto 12px' }}>📄</div>
                    <p style={{ fontSize: 14, fontWeight: 600, color: T.textSub, margin: '0 0 8px' }}>No activity yet</p>
                    <Link href="/sop-generator" style={{ fontSize: 12, fontWeight: 700, color: T.teal, textDecoration: 'none' }}>Generate your first SOP →</Link>
                  </div>
                ) : (
                  <div>
                    {recent.map((item) => (
                      <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', borderBottom: `1px solid ${T.border}`, transition: 'background 0.15s' }}
                        onMouseEnter={e => (e.currentTarget.style.background = T.tile)}
                        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                      >
                        <div style={{ width: 42, height: 42, borderRadius: 13, background: T.tealLight, border: `1px solid #1F7F68`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 19, flexShrink: 0 }}>
                          {item.type === 'sop' ? '📝' : item.type === 'cv' ? '📄' : '✉️'}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ fontFamily: T.fontHead, fontSize: 13, fontWeight: 700, color: T.tealDark, margin: '0 0 3px' }}>{genTypeLabel(item.type)}</p>
                          <p style={{ fontSize: 11, color: T.muted, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.university ?? 'No university specified'}</p>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
                          <span style={{ fontSize: 10, fontWeight: 800, padding: '3px 10px', borderRadius: 50, background: T.tealLight, color: T.teal, border: `1px solid #1F7F68` }}>
                            {item.type.toUpperCase()}
                          </span>
                          <span style={{ fontSize: 10, color: T.muted }}>
                            {new Date(item.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {/* ── ROW 3: Quick Links ── */}
            {/* 2 cols on mobile, 4 cols on sm+ */}
            <Card>
              <CardHeader label="Explore" title="Quick Links" />
              <div style={{ padding: 20 }}>
                <div className="quicklinks-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
                  {[
                    { label: 'Generate SOP',      icon: '📝', href: '/sop-generator'    },
                    { label: 'Analyze Profile',   icon: '📊', href: '/profile-analyzer' },
                    { label: 'Find Universities', icon: '🏛️', href: '/university-finder' },
                    { label: 'AI Chat',           icon: '💬', href: '/chatbot'          },
                  ].map(({ label, icon, href }) => (
                    <Link key={href} href={href} style={{ textDecoration: 'none' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 10, cursor: 'pointer' }}
                        onMouseEnter={e => { const ic = (e.currentTarget as HTMLDivElement).querySelector('.ql-icon') as HTMLDivElement; if (ic) { ic.style.borderColor = T.teal; ic.style.background = T.tealLight; ic.style.transform = 'translateY(-3px)'; } }}
                        onMouseLeave={e => { const ic = (e.currentTarget as HTMLDivElement).querySelector('.ql-icon') as HTMLDivElement; if (ic) { ic.style.borderColor = '#1F7F68'; ic.style.background = T.tile; ic.style.transform = 'translateY(0)'; } }}
                      >
                        <div className="ql-icon" style={{ width: 56, height: 56, borderRadius: '50%', background: T.tile, border: `2px solid #1F7F68`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, transition: 'all 0.18s' }}>{icon}</div>
                        <p style={{ fontSize: 13, fontWeight: 700, color: T.tealDark, margin: 0 }}>{label}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </Card>


          </>
        )}
      </div>

      <style>{`
        /* globals.css forces dark text on every input; this scoped block makes the
           form fields in this dark page readable (also used by the cards inside it). */
        .pf { color-scheme: dark; }
        .pf input, .pf textarea, .pf select {
          color: #F4F8FC !important;
          -webkit-text-fill-color: #F4F8FC !important;
          caret-color: #00D6A0;
        }
        .pf input::placeholder, .pf textarea::placeholder {
          color: #5E7391 !important;
          -webkit-text-fill-color: #5E7391 !important;
        }
        .pf input:-webkit-autofill, .pf input:-webkit-autofill:hover, .pf input:-webkit-autofill:focus,
        .pf textarea:-webkit-autofill, .pf select:-webkit-autofill {
          -webkit-text-fill-color: #F4F8FC !important;
          -webkit-box-shadow: 0 0 0 1000px #12233A inset !important;
          box-shadow: 0 0 0 1000px #12233A inset !important;
          caret-color: #00D6A0 !important;
        }
        .pf input:focus, .pf textarea:focus, .pf select:focus { border-color: #2A6B63 !important; outline: none; }
        .pf select option { background: #0E1A2B; color: #F4F8FC; }
        .pf a:focus-visible, .pf button:focus-visible { outline: 2px solid #00D6A0; outline-offset: 2px; }
        @media (max-width: 1023px) { .pf { padding-top: 56px; } }
        @media (min-width: 640px) {
          .profile-row1 { grid-template-columns: 2fr 1fr !important; }
          .profile-row2 { grid-template-columns: 1fr 1fr !important; }
          .info-grid    { grid-template-columns: 1fr 1fr !important; }
          .quicklinks-grid { grid-template-columns: repeat(4, 1fr) !important; }
          .upgrade-inner {
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
            padding: 28px 32px !important;
          }
        }
      `}</style>
    </div>
  );
}