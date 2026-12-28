// components/Sidebar.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, onAuthStateChanged } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { useState, useEffect } from 'react';
import {
  Home, User, FileText, History, BarChart,
  BookOpen, MessageCircle, FolderCheck, Landmark, Trophy,
  LogOut, ChevronRight, Compass, Menu, X, Star, Users, Settings, Rocket, ArrowRight,
  Mail, Info, Newspaper
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const allNavItems = [
  { href: '/dashboard',          label: 'Dashboard',          icon: Home          },
  { href: '/profile',            label: 'My Profile',         icon: User          },
  { href: '/sop-generator',      label: 'SOP & Letters',      icon: FileText      },
  { href: '/profile-analyzer',   label: 'Profile Analyzer',   icon: BarChart      },
  { href: '/document-checker',   label: 'Document Checker',   icon: FolderCheck   },
  { href: '/chatbot',            label: 'AI Assistant',       icon: MessageCircle },
  { href: '/sop-history',        label: 'History',            icon: History       },
  { href: '/university-finder',  label: 'Universities',       icon: Landmark      },
  { href: '/scholarship-finder', label: 'Scholarships',       icon: Trophy        },
  { href: '/abroad-guide',       label: 'Study Abroad Guide', icon: BookOpen      },
];

const SIDEBAR_W = 224;

// Pages that visitors can open without an account. While we are still finding out
// whether someone is signed in, the menu stays hidden on these pages so a visitor
// never sees it flash up. Everywhere else it is shown until we know better.
const PUBLIC_ROUTES = ['/', '/login', '/signup', '/forgot-password', '/reset-password', '/terms', '/privacy', '/contact', '/reviews', '/abroad-guide', '/about', '/blog'];
const AUTH_HINT_KEY = 'uniquest_signed_in';

// Reusable nav link component for Help section items
function HelpLink({
  href, label, icon: Icon, active, badge,
}: {
  href: string; label: string; icon: LucideIcon; active: boolean; badge?: string;
}) {
  return (
    <Link
      href={href}
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '7px 8px', borderRadius: 8, textDecoration: 'none',
        marginBottom: 1,
        background: active ? '#142338' : 'transparent',
        color: active ? '#00D6A0' : '#A9B8CC',
        fontWeight: active ? 800 : 600,
        fontSize: 13, transition: 'background 0.15s, color 0.15s',
        position: 'relative',
      }}
      onMouseEnter={e => { if (!active) { e.currentTarget.style.background = '#101D2E'; e.currentTarget.style.color = '#F8FAFC'; } }}
      onMouseLeave={e => { if (!active) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#A9B8CC'; } }}
    >
      {active && (
        <div style={{
          position: 'absolute', left: 0, top: '20%', bottom: '20%',
          width: 3, borderRadius: '0 3px 3px 0', background: '#00D6A0',
        }} />
      )}
      <div style={{
        width: 30, height: 30, borderRadius: 8,
        background: active ? '#142338' : '#101D2E',
        border: `1px solid ${active ? '#24516A' : '#20344B'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <Icon size={14} color={active ? '#00D6A0' : (badge ? '#FBBF24' : '#718096')} />
      </div>
      <span style={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap' }}>{label}</span>
      {active
        ? <ChevronRight size={12} color="#1D9E75" />
        : badge && (
          <span style={{
            fontSize: 9.5, fontWeight: 800, color: '#FBBF24',
            background: '#3A3016', border: '1px solid rgba(251,191,36,0.3)',
            borderRadius: 999, padding: '1px 7px', letterSpacing: '0.04em', flexShrink: 0,
          }}>{badge}</span>
        )
      }
    </Link>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDesktop, setIsDesktop]   = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authReady, setAuthReady]   = useState(false); // has Firebase told us yet?
  const [signedInHint, setSignedInHint] = useState(false); // remembered from the last visit

  const groups = [
    { label: 'Workspace', items: ['/dashboard', '/profile'] },
    { label: 'AI Tools',  items: ['/sop-generator', '/profile-analyzer', '/document-checker', '/chatbot', '/sop-history'] },
    { label: 'Discover',  items: ['/university-finder', '/scholarship-finder', '/abroad-guide'] },
  ];

  useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 1024);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    // Remembered from last time, so signed-in people do not see the menu pop in late
    const hintTimer = setTimeout(() => {
      try { setSignedInHint(localStorage.getItem(AUTH_HINT_KEY) === '1'); } catch {}
    }, 0);

    const unsub = onAuthStateChanged(auth, (user) => {
      setIsLoggedIn(!!user);
      setAuthReady(true);
      try {
        if (user) localStorage.setItem(AUTH_HINT_KEY, '1');
        else localStorage.removeItem(AUTH_HINT_KEY);
      } catch {}
    });
    return () => { clearTimeout(hintTimer); unsub(); };
  }, []);

  const isPublicRoute = PUBLIC_ROUTES.includes(pathname ?? '') || (pathname ?? '').startsWith('/blog/');
  // The menu is for signed-in users only
  const showSidebar = authReady ? isLoggedIn : (signedInHint || !isPublicRoute);

  // Lets pages know whether the mobile top bar exists (see the padding rules on public pages)
  useEffect(() => {
    document.documentElement.dataset.sidebar = showSidebar ? 'on' : 'off';
    return () => { delete document.documentElement.dataset.sidebar; };
  }, [showSidebar]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const handleSignOut = async () => {
    await signOut(auth);
    router.push('/login');
  };

  // Take a Tour: the tour component only lives on /dashboard, so we must
  // (a) reset the "completed" flag and (b) make sure the user is on /dashboard.
  const handleRestartTour = () => {
    try { localStorage.removeItem('uniquest_tour_completed'); } catch {}
    setMobileOpen(false);
    if (pathname === '/dashboard') {
      // Already on the dashboard: tell the mounted tour to start right now.
      window.dispatchEvent(new Event('uniquest:start-tour'));
    } else {
      // Anywhere else: go to the dashboard; ?tour=1 makes the tour auto-start.
      router.push('/dashboard?tour=1');
    }
  };

  const sidebarContent = (
    <aside style={{
      width: SIDEBAR_W, background: '#091321',
      borderRight: '1px solid #20344B', display: 'flex',
      flexDirection: 'column', fontFamily: "'Nunito', sans-serif",
      height: '100%', overflowY: 'auto', flexShrink: 0,
      color: '#A9B8CC',
    }}>

      {/* Logo */}
      <div style={{ height: 68, padding: '12px 16px', borderBottom: '1px solid #20344B', display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{
          width: 54, height: 42, flexShrink: 0, display: 'grid', placeItems: 'center',
          borderRadius: 12, border: '1px solid #1D3350',
          background: 'linear-gradient(135deg, #12233A 0%, #0B1B2D 100%)',
        }}>
          <img src="/logo-mark.png" alt="UniQuest AI" style={{ width: 40, height: 'auto', maxHeight: 30, objectFit: 'contain' }} />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 14, fontWeight: 900, color: '#F8FAFC', margin: 0, lineHeight: 1.2 }}>UniQuest AI</p>
          <p style={{ fontSize: 8, fontWeight: 700, color: '#718096', margin: 0, marginTop: 3 }}>by Ariesian Tech</p>
        </div>
        {!isDesktop && (
          <button onClick={() => setMobileOpen(false)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 8, border: '1px solid #1D3350', background: '#12233A', cursor: 'pointer', flexShrink: 0 }} aria-label="Close sidebar">
            <X size={16} color="#A9B8CC" />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '10px 10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {groups.map((group) => {
          const groupItems = allNavItems.filter(n => group.items.includes(n.href));
          return (
            <div key={group.label} style={{ marginBottom: 8 }}>
              <p style={{ fontSize: 9, fontWeight: 800, color: '#718096', textTransform: 'uppercase', letterSpacing: '0.10em', padding: '6px 8px 4px', margin: 0 }}>
                {group.label}
              </p>
              {groupItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link key={item.href} href={item.href}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '7px 8px', borderRadius: 8, textDecoration: 'none', marginBottom: 1,
                      background: active ? 'linear-gradient(90deg, #0E6B55 0%, #0B4A44 100%)' : 'transparent',
                      border: `1px solid ${active ? '#1A8F73' : 'transparent'}`,
                      color: active ? '#FFFFFF' : '#A9B8CC',
                      fontWeight: active ? 800 : 600, fontSize: 13,
                      transition: 'background 0.15s, color 0.15s', position: 'relative',
                    }}
                    onMouseEnter={e => { if (!active) { e.currentTarget.style.background = '#101D2E'; e.currentTarget.style.color = '#F8FAFC'; } }}
                    onMouseLeave={e => { if (!active) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#A9B8CC'; } }}
                  >
                    <div style={{ width: 27, height: 27, borderRadius: 7, background: active ? 'rgba(0,214,160,0.16)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Icon size={15} color={active ? '#19F0B8' : '#7488A3'} />
                    </div>
                    <span style={{ flex: 1 }}>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          );
        })}

        {/* Help group */}
        <div style={{ marginBottom: 8 }}>
          <p style={{ fontSize: 9, fontWeight: 800, color: '#718096', textTransform: 'uppercase', letterSpacing: '0.10em', padding: '6px 8px 4px', margin: 0 }}>
            Help
          </p>

          <HelpLink
            href="/settings"
            label="Settings"
            icon={Settings}
            active={pathname === '/settings'}
          />

          {/* Take a Tour */}
          <button onClick={handleRestartTour}
            style={{
              display: 'flex', alignItems: 'center', gap: 10, width: '100%',
              padding: '7px 8px', borderRadius: 8, background: 'transparent',
              border: 'none', cursor: 'pointer', color: '#A9B8CC', fontSize: 13,
              fontWeight: 600, fontFamily: "'Nunito', sans-serif",
              transition: 'background 0.15s, color 0.15s', marginBottom: 1,
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#101D2E'; e.currentTarget.style.color = '#F8FAFC'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#A9B8CC'; }}
          >
            <div style={{
              width: 30, height: 30, borderRadius: 8, background: '#101D2E', border: '1px solid #20344B',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <Compass size={14} color="#718096" />
            </div>
            Take a Tour
          </button>

          {/* Student Reviews */}
          <HelpLink
            href="/reviews"
            label="Student Reviews"
            icon={Users}
            active={pathname === '/reviews'}
          />

          {/* Give Feedback */}
          <HelpLink
            href="/feedback"
            label="Give Feedback"
            icon={Star}
            active={pathname === '/feedback'}
            badge="NEW"
          />

          <HelpLink
            href="/blog"
            label="Blog"
            icon={Newspaper}
            active={(pathname ?? '').startsWith('/blog')}
          />

          <HelpLink
            href="/about"
            label="About Us"
            icon={Info}
            active={pathname === '/about'}
          />

          <HelpLink
            href="/contact"
            label="Contact Us"
            icon={Mail}
            active={pathname === '/contact'}
          />
        </div>
      </nav>

      {/* Footer */}
      <div style={{ padding: '8px 10px 12px', borderTop: '1px solid #20344B' }}>
        <Link href="/university-finder" onClick={() => setMobileOpen(false)} style={{
          display: 'flex', alignItems: 'center', gap: 10, padding: '12px 10px', borderRadius: 12,
          textDecoration: 'none', color: '#F8FAFC',
          background: 'linear-gradient(135deg, #0E5A49 0%, #0B3B3A 100%)', border: '1px solid #1A8F73',
        }}>
          <Rocket size={26} color="#19F0B8" style={{ flexShrink: 0 }} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 13, fontWeight: 900 }}>Dream Bigger</span>
            <span style={{ display: 'block', marginTop: 2, fontSize: 10.5, color: '#BFE9DE', lineHeight: 1.3 }}>Study Abroad with UniQuest AI</span>
          </span>
          <span style={{ width: 26, height: 26, borderRadius: '50%', background: '#00D6A0', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
            <ArrowRight size={14} color="#03150F" />
          </span>
        </Link>
        <nav aria-label="Legal" style={{ marginTop: 10, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, fontSize: 11 }}>
          <Link href="/terms" onClick={() => setMobileOpen(false)} style={{
            color: pathname === '/terms' ? '#00D6A0' : '#7488A3', fontWeight: pathname === '/terms' ? 800 : 600, textDecoration: 'none',
          }}>Terms</Link>
          <span aria-hidden="true" style={{ color: '#3B5470' }}>·</span>
          <Link href="/privacy" onClick={() => setMobileOpen(false)} style={{
            color: pathname === '/privacy' ? '#00D6A0' : '#7488A3', fontWeight: pathname === '/privacy' ? 800 : 600, textDecoration: 'none',
          }}>Privacy</Link>
        </nav>
        {isLoggedIn && (
          <button onClick={handleSignOut} aria-label="Sign out" style={{
            marginTop: 4, width: '100%', height: 30, display: 'flex', alignItems: 'center',
            justifyContent: 'center', gap: 6, border: 0, background: 'transparent',
            color: '#7488A3', cursor: 'pointer', fontSize: 11, fontFamily: "'Nunito', sans-serif",
          }}>
            <LogOut size={12} /> Sign Out
          </button>
        )}
      </div>
    </aside>
  );

  // Visitors who are not signed in get the full page, with no menu
  if (!showSidebar) return null;

  return (
    <>
      {/* Mobile top bar */}
      {!isDesktop && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 40, background: '#091321', borderBottom: '1px solid #20344B', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', height: 56, fontFamily: "'Nunito', sans-serif" }}>
          <button onClick={() => setMobileOpen(true)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: 9, border: '1px solid #24516A', background: '#142338', cursor: 'pointer' }} aria-label="Open menu">
            <Menu size={18} color="#00D6A0" />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              width: 46, height: 36, display: 'grid', placeItems: 'center',
              borderRadius: 10, border: '1px solid #1D3350',
              background: 'linear-gradient(135deg, #12233A 0%, #0B1B2D 100%)',
            }}>
              <img src="/logo-mark.png" alt="UniQuest AI" style={{ width: 34, height: 'auto', maxHeight: 26, objectFit: 'contain' }} />
            </span>
            <p style={{ fontSize: 15, fontWeight: 900, color: '#fff', margin: 0 }}>UniQuest AI</p>
          </div>
          <div style={{ width: 36 }} />
        </div>
      )}

      {/* Desktop sidebar */}
      {isDesktop && (
        // Fixed (not sticky): globals.css sets overflow-x:hidden on html/body, which
        // stops sticky from working. The outer div keeps the space in the layout.
        <div style={{ width: SIDEBAR_W, flexShrink: 0 }}>
          <div style={{ position: 'fixed', top: 0, left: 0, bottom: 0, width: SIDEBAR_W, zIndex: 30 }}>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Mobile overlay */}
      {!isDesktop && mobileOpen && (
        <div onClick={() => setMobileOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 49, background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(2px)' }} />
      )}

      {/* Mobile drawer */}
      {!isDesktop && (
        <div style={{ position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 50, transform: mobileOpen ? 'translateX(0)' : 'translateX(-100%)', transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)', width: SIDEBAR_W, overflowY: 'auto' }}>
          {sidebarContent}
        </div>
      )}
    </>
  );
}