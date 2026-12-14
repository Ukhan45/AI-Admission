// components/SavedProfileNotice.tsx
'use client';

import Link from 'next/link';

// `dark` selects the dark dashboard theme. Off by default so light pages are unchanged.
export default function SavedProfileNotice({ show, dark = false }: { show: boolean; dark?: boolean }) {
  if (!show) return null;
  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: 8, marginBottom: 16,
        background: dark ? '#0F2D2A' : '#F0FAF6', border: dark ? '1px solid #1F7F68' : '1.5px solid #B6E8D4', color: dark ? '#7FE9CF' : '#0F6E56',
        borderRadius: 14, padding: '10px 16px', fontSize: 13, fontWeight: 600,
      }}
    >
      <span>✅ Filled in from your saved profile. Anything you change here is saved when you run this tool.</span>
      <Link href="/profile" style={{ color: dark ? '#00D6A0' : '#1D9E75', fontWeight: 800, textDecoration: 'none' }}>
        Edit profile →
      </Link>
    </div>
  );
}
