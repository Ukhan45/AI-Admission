'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';

// Header button for the public legal pages: "Dashboard" for signed-in users,
// "Get Started" for visitors.
export default function LegalHeaderAction() {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => onAuthStateChanged(auth, (user) => setSignedIn(!!user)), []);

  return (
    <Link
      href={signedIn ? '/dashboard' : '/signup'}
      className="rounded-full bg-[#00D6A0] px-4 py-2 text-sm font-bold text-[#03150F] hover:brightness-110 transition"
    >
      {signedIn ? 'Dashboard' : 'Get Started'}
    </Link>
  );
}