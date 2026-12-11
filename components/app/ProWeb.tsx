import Link from 'next/link';
import { useContext } from 'react';
import { appStoreUrl, track, referrerHost } from '../../lib/analytics';
import { FREE } from '../../lib/app/chrome';
import { PRO } from '../../lib/app/pro';
import { GOAL } from './ProNext';
import { StoreButton, StoreCtx } from './store';

// "No iPhone? Study on the web": the predictor's result ask for visitors who cannot
// install the iPhone app (Android always; laptops in the web arm of the predlap A/B,
// lib/abTest.ts). Same gold-edged card as ProNext (styles/pro.css .pr-next) so the two
// read as one system. Every line here is something /study does today: CK Gold one
// question at a time with the why and the why-not, spaced review written to the same
// account the phone reads. The desk has no timer and no readiness, so this never
// promises either. GA4 pro_click {location: 'predictor_web', device}.

export const WEB_PRO_HREF = '/pro?from=predictor_web';

export function webGap(mostLikely: number): { lead: string; gold: string; gap: number } {
  const c = Math.round(mostLikely);
  if (c >= GOAL) return { lead: '', gold: `Stay at ${GOAL} through test day.`, gap: 0 };
  const gap = GOAL - c;
  return { lead: `From ${c} to ${GOAL}: `, gold: `the ${gap} ${gap === 1 ? 'point' : 'points'}, in your browser.`, gap };
}

const STEPS: [string, string][] = [
  ['2,500+ CK Gold questions.', 'One at a time, with why the answer is right and why each other choice is wrong.'],
  ['Your misses come back.', 'Spaced review brings each one back until you get it right.'],
  ['One account.', 'Your progress is already in the iPhone app when you open it.'],
];

const ARROW = (
  <svg className="pr-arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export default function ProWeb({ mostLikely, device }: { mostLikely: number; device: 'android' | 'desktop' }) {
  const s = useContext(StoreCtx);
  const g = webGap(mostLikely);
  const android = device === 'android';
  return (
    <div className="mk isl">
      <section className="pr-next pr-web" aria-labelledby="predictor-web-h">
        <div className="pr-next-c">
          <p className="pr-eyebrow"><span className="pr-dot" aria-hidden="true" />{android ? 'NO IPHONE? STUDY ON THE WEB' : 'STUDY ON THE WEB, WITH PRO'}</p>
          <h3 className="pr-next-h" id="predictor-web-h">{g.lead}<span className="pr-gold">{g.gold}</span></h3>
          <div className="pr-next-act">
            <Link
              className="pr-btn"
              href={WEB_PRO_HREF}
              onClick={() => track('pro_click', { location: 'predictor_web', device, item: 'get_pro', gap: g.gap, target: '/pro', page: '/step-2-score-predictor', ref: referrerHost() })}
            >
              Get Pro on the web{ARROW}
            </Link>
            <p className="pr-next-pr">
              <b>{PRO.yearly.price}</b> a year, or <b>{PRO.monthly.price}</b> a month.{' '}
              {android ? 'Works in Chrome on Android and on any laptop. ' : ''}Sign in with Google.
            </p>
          </div>
        </div>
        <div className="pr-web-r">
          <ol className="pr-next-steps">
            {STEPS.map(([b, t], i) => (
              <li key={b}><span className="pr-n" aria-hidden="true">{i + 1}</span><span><b>{b}</b> {t}</span></li>
            ))}
          </ol>
          {!android && (
            <p className="pr-web-alt">
              On an iPhone? The app is free.{' '}
              <a
                href={appStoreUrl(s.ct)}
                onClick={() => track('store_click', { source: s.ct, location: 'result', page_type: s.type, page: s.page, ref: referrerHost(), item: 'web_card_app_line' })}
              >
                Get Step Gunner
              </a>
            </p>
          )}
        </div>
      </section>
      <style jsx global>{`
        .mk .pr-web-r { display: grid; gap: 14px; align-content: start; min-width: 0; }
        .mk .pr-web-alt { font-size: 14px; line-height: 1.5; color: var(--pro-ink-3); }
        .mk .pr-web-alt a { color: #fff; text-decoration: underline; text-decoration-color: rgba(255, 200, 61, .5); text-underline-offset: .2em; }
      `}</style>
    </div>
  );
}

/** The predictor's phone sticky bar. One element for both asks, because chromeClient
 *  keeps a reference to the first .sticky it finds on load: swapping the node would
 *  leave it toggling a detached bar. Android gets the web Pro ask; everyone else the app. */
export function PredictorSticky({ web, mostLikely }: { web: boolean; mostLikely: number | null }) {
  const g = mostLikely == null ? null : webGap(mostLikely);
  return (
    <div className="mk isl">
      <div className="sticky" role="region" aria-label={web ? 'Pro on the web' : 'Get the app'}>
        {web ? (
          <>
            <div className="sticky-t"><b>{g && g.gap > 0 ? `${g.gap} points to ${GOAL}.` : `Keep it above ${GOAL}.`}</b><span>Study on the web with Pro.</span></div>
            <span className="mk isl">
              <Link
                className="pr-btn sm"
                href={WEB_PRO_HREF}
                onClick={() => track('pro_click', { location: 'predictor_web', device: 'android', item: 'sticky', gap: g?.gap ?? 0, target: '/pro', page: '/step-2-score-predictor', ref: referrerHost() })}
              >
                Get Pro
              </Link>
            </span>
          </>
        ) : (
          <>
            <div className="sticky-t"><b>The weeks after your form are yours.</b><span>{FREE}</span></div>
            <StoreButton loc="sticky">Get Step Gunner free</StoreButton>
          </>
        )}
      </div>
    </div>
  );
}
