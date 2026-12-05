// lib/useRedirectIfAuthenticated.ts
// For pages that only make sense when signed out (login, signup): if the user
// is already signed in, send them to the dashboard instead of showing the form.
//
// Pass a ref and set ref.current = true while the page is signing someone in or
// creating an account, so this redirect does not cut that work short.
'use client';

import { useEffect, useState, type MutableRefObject } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';

// Returns true while we are still finding out whether the user is signed in
// (render a loader, not the form, so a signed-in user never sees a flash of it).
export function useRedirectIfAuthenticated(
  pausedRef?: MutableRefObject<boolean>,
  to: string = '/dashboard'
): boolean {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && !pausedRef?.current) {
        router.replace(to); // replace: the Back button must not return to the login page
        return;             // keep showing the loader while we navigate
      }
      setChecking(false);
    });
    return () => unsubscribe();
  }, [router, to, pausedRef]);

  return checking;
}
