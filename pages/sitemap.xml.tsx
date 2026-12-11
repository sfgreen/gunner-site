import type { GetServerSideProps } from 'next';
import { allGuideSlugs } from '../lib/guides';
import { allFormSlugs } from '../lib/forms';
import { SHELVES } from '../lib/shelf';
import { sitemapPathways } from '../lib/pathways/data';
import LASTMOD from '../data/sitemap_lastmod.json';

// The site's XML sitemap, generated on request so new clerkship guides appear the
// moment they are registered in lib/guides/index.ts (no build step to remember).
const BASE = 'https://stepgunner.com';

// lastmod is each page's last real content change, computed from git history by
// scripts/update_sitemap_lastmod.py into data/sitemap_lastmod.json (Vercel builds from a
// shallow clone, so git cannot run here). Never stamp a date that is not in that file:
// Google ignores lastmod site-wide once it sees fake ones. A path missing from the file
// gets no lastmod, and scripts/seo_verify.py fails on it.
const LASTMOD_BY_PATH: Record<string, string> = LASTMOD.lastmod;

function urlNode(loc: string, changefreq: string, priority: string): string {
  const lastmod = LASTMOD_BY_PATH[loc];
  return `  <url><loc>${BASE}${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}<changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`;
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const staticPages = [
    urlNode('/', 'weekly', '1.0'),
    urlNode('/readiness', 'weekly', '0.9'),
    urlNode('/wards', 'weekly', '0.8'),
    urlNode('/wards/abg-interpretation', 'monthly', '0.8'),
    urlNode('/wards/soap-note', 'monthly', '0.8'),
    urlNode('/step-2-score-predictor', 'weekly', '0.9'),
    urlNode('/guides', 'weekly', '0.8'),
    urlNode('/research', 'weekly', '0.8'),
    urlNode('/research/nbme-to-step-2', 'weekly', '0.9'),
    // The published dataset behind the research cluster and the form pages.
    urlNode('/data/nbme-step2', 'monthly', '0.9'),
    urlNode('/research/free-120-to-step-2', 'monthly', '0.9'),
    urlNode('/research/dedicated-calendar', 'monthly', '0.9'),
    urlNode('/research/which-nbme-is-most-predictive', 'monthly', '0.9'),
    urlNode('/research/model-misses-app-users', 'monthly', '0.9'),
    urlNode('/research/step-2-ck-time-per-question', 'monthly', '0.9'),
    urlNode('/research/most-missed-step-2-ck-topics', 'monthly', '0.9'),
    urlNode('/step-2-score-by-specialty', 'monthly', '0.9'),
    urlNode('/step-2-ck-percentiles', 'monthly', '0.9'),
    urlNode('/step-2-score-explained', 'monthly', '0.9'),
    urlNode('/shelf-percentiles', 'monthly', '0.9'),
    urlNode('/step-2-ck-emergency-medicine', 'monthly', '0.9'),
    urlNode('/readiness/methodology', 'monthly', '0.7'),
    // The Free 120 interfaces are static pages under public/, so they are easy to
    // forget here; scripts/seo_verify.py fails the build if a live route goes
    // missing from this list again.
    urlNode('/free120', 'monthly', '0.9'),
    urlNode('/free120step2021', 'monthly', '0.8'),
    urlNode('/free120step2019', 'monthly', '0.8'),
    // Chiefs program page only: /c/<code> and /chiefs/me are per-person and noindex.
    urlNode('/chiefs', 'monthly', '0.5'),
    urlNode('/support', 'yearly', '0.4'),
    urlNode('/privacy', 'yearly', '0.3'),
    urlNode('/terms', 'yearly', '0.3'),
  ];
  const guidePages = allGuideSlugs().map((slug) => urlNode(`/guides/${slug}`, 'monthly', '0.8'));
  // Per-form conversion pages: the hub owns the broad query, each child owns
  // its own form query, so they do not compete.
  const formPages = allFormSlugs().map((slug) => urlNode(`/step-2-score-predictor/${slug}`, 'monthly', '0.8'));
  const shelfPages = SHELVES.map((sh) => urlNode(`/shelf-percentiles/${sh.slug}`, 'monthly', '0.8'));
  // ED pathways: every live article (published or signedOff in
  // content/pathway-articles/<slug>.json) and the hub with them. lastmod is the
  // article's own date, the one signal Google reads here.
  const pathwayPages = sitemapPathways().map(
    (p) => `  <url><loc>${BASE}${p.path}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ''}</url>`,
  );

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    [...staticPages, ...guidePages, ...formPages, ...shelfPages, ...pathwayPages].join('\n') +
    `\n</urlset>\n`;

  res.setHeader('Content-Type', 'application/xml');
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate');
  res.write(xml);
  res.end();
  return { props: {} };
};

// Never renders; the response is written in getServerSideProps.
export default function Sitemap() {
  return null;
}
