// Homepage in the app look (2026-10-21, the approved SITE_M3_VISUAL mock). It routes by
// where the student is this week (wards, shelf, Step 2, ED), keeps the readiness check
// as the first section under the fold (the same computeReadiness as /readiness), and
// asks for the app once in the hero. The out-of-sample "within 7" figure comes from
// track_record_json (server-side, 1h cache), with the last published value as fallback.
// ?ref=CODE keeps working: client.js switches every store button to ct=referral and
// copies the invite link (stepgunner.com/?ref=CODE) on the tap. No em or en dashes in copy.
import type { GetServerSideProps } from 'next';
import WardsPage from '../components/WardsPage';
import { homeHtml } from '../lib/wards/render';
import { publishedEntries } from '../lib/pathways/data';

type HomePathway = { slug: string; title: string; world: string };

const TRACK_RECORD_URL = 'https://us-central1-stepgunner-79ae7.cloudfunctions.net/track_record_json';
const WITHIN7_FALLBACK = 80;

export default function Home({ within7, pathways }: { within7: number; pathways: HomePathway[] }) {
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'Step Gunner',
    operatingSystem: 'iOS', applicationCategory: 'EducationalApplication',
    url: 'https://stepgunner.com', description: 'Step 2 CK prep for the clerkship year: short sessions between patients, spaced review and a calibrated readiness range.',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    author: { '@type': 'Organization', name: 'Rezumab LLC' },
  };
  return (
    <WardsPage
      page="home"
      html={homeHtml({ within7, pathways })}
      mountOpts={{ referral: true }}
      head={{
        title: 'Step Gunner | Shelf exams and Step 2 CK, built for the 270',
        description: 'Honor every shelf and see how far you are from 270: pin your rotation, study between patients, and turn NBME and UWSA scores into a Step 2 CK range.',
        path: '/',
        jsonLd: [jsonLd],
      }}
    />
  );
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  let within7 = WITHIN7_FALLBACK;
  try {
    const r = await fetch(TRACK_RECORD_URL, { headers: { accept: 'application/json' } });
    if (r.ok) {
      const rec = (await r.json()) as { bySource?: { forum?: { within7Pct?: number } } } | null;
      const v = rec?.bySource?.forum?.within7Pct;
      if (typeof v === 'number' && v > 0 && v <= 100) within7 = Math.round(v);
    }
  } catch {
    within7 = WITHIN7_FALLBACK;
  }
  // Live articles only (published or signed off), the same gate as the sitemap.
  const pathways: HomePathway[] = publishedEntries()
    .filter((e) => e.live)
    .map((e) => ({ slug: e.slug, title: e.pathway.title, world: e.pathway.world }));
  return { props: { within7, pathways } };
};
