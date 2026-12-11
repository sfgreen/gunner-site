import { useEffect, useState } from 'react';
import { track } from './analytics';

// Device class and a tiny client-side A/B split. Both run after mount only, so the
// server render (what Google indexes) is always the default page.
//
// GA4 on this property has no custom dimensions registered, so event parameters are
// invisible to the Data API. Arms are therefore written into EVENT NAMES
// (`ab_<test>_<arm>_<step>`), which the API can count without any admin change.

export type DeviceClass = 'ios' | 'android' | 'desktop';

/** iPhone/iPad (including iPadOS reporting as a Mac), Android, or anything else. null before mount. */
export function useDeviceClass(): DeviceClass | null {
  const [d, setD] = useState<DeviceClass | null>(null);
  useEffect(() => {
    try {
      const ua = navigator.userAgent || '';
      if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) setD('ios');
      else if (/Android/i.test(ua)) setD('android');
      else setD('desktop');
    } catch {
      setD('desktop');
    }
  }, []);
  return d;
}

const key = (test: string) => `ab:${test}`;

/** The arm this browser is in, assigned 50/50 on first eligible visit and kept in
 *  localStorage. null while not eligible or before mount. Fires `ab_<test>_<arm>_assign` once. */
export function useArm<A extends string>(test: string, arms: readonly A[], eligible: boolean): A | null {
  const [arm, setArm] = useState<A | null>(null);
  useEffect(() => {
    if (!eligible) return;
    let a: A | null = null;
    try {
      const saved = localStorage.getItem(key(test)) as A | null;
      if (saved && arms.includes(saved)) a = saved;
    } catch {
      /* storage blocked: assign for this page view only */
    }
    if (!a) {
      a = arms[Math.floor(Math.random() * arms.length)];
      try { localStorage.setItem(key(test), a); } catch { /* see above */ }
      track(`ab_${test}_${a}_assign`, { test, arm: a });
    }
    setArm(a);
  }, [test, eligible, arms]);
  return arm;
}

/** The arm saved for a test, if any (for steps on other pages, e.g. /pro after paying). */
export function savedArm(test: string): string | null {
  try {
    return localStorage.getItem(key(test));
  } catch {
    return null;
  }
}

/** One arm-tagged event: `ab_<test>_<arm>_<step>`. */
export function trackArm(test: string, arm: string | null, step: string, params: Record<string, unknown> = {}): void {
  if (!arm) return;
  track(`ab_${test}_${arm}_${step}`, { test, arm, ...params });
}
