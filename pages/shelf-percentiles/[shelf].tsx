import Link from 'next/link';
import { GetStaticPaths, GetStaticProps } from 'next';
import {
  AppShell, ArticleBody, ArticleHeader, Faq, faqJsonLd, Hero, Section, Table,
} from '../../components/app';
import type { FaqItem } from '../../components/app';
import { PageHead, Pitch, ResearchStyles, W820 } from '../../components/app/research';
import ShelfCalc from '../../components/shelf/ShelfCalc';
import { track } from '../../lib/analytics';
import {
  SCHOOL_LINES, SHELVES, SOURCE, ShelfPage, pctLabel, scoreFor, shelfBySlug, shelfPercentile, tableRows,
} from '../../lib/shelf';

// /shelf-percentiles/<shelf>: one NBME shelf, the calculator, the full table, the
// scores two schools use for honors, and the app ask. Numbers come from lib/shelf
// (Texas Tech's tables of NBME 2022-23 to 2024-25 norms), so every figure on the
// page is computed, never typed. No em or en dashes.

const UPDATED = 'December 2026';

function faq(sh: ShelfPage): FaqItem[] {
  const k = sh.tables[0].key;
  const [hon75a, hon75b] = [scoreFor(k, 0, 75), scoreFor(k, 1, 75)];
  const [hon80a, hon80b] = [scoreFor(k, 0, 80), scoreFor(k, 1, 80)];
  const core = sh.tables.length > 1 ? ` ${sh.tables[0].label} exam` : '';
  return [
    { q: `What is a good ${sh.short} shelf score?`,
      a: `It depends on your school's lines. On NBME's national data, the 75th percentile (UTHSC's honors line) is **${hon75a}** in clerkships 1 to 3 and **${hon75b}** in clerkships 4 to 6 on the ${sh.short}${core} shelf. The 80th percentile (Texas Tech's honors line) is **${hon80a}** and **${hon80b}**.` },
    { q: `What percentile is an 80 on the ${sh.short} shelf?`,
      a: `About the **${pctLabel(shelfPercentile(k, 80, 0))}** in clerkships 1 to 3 and the **${pctLabel(shelfPercentile(k, 80, 1))}** in clerkships 4 to 6${core ? `, on the${core}` : ''}. That is NBME's 2022-23 to 2024-25 national data, as published by Texas Tech.` },
    { q: 'Why does the same score get a lower percentile later in the year?',
      a: 'Students who take a shelf later have already done more clerkships, so scores run higher. NBME publishes separate norms by quarter for that reason, and many schools grade against the quarter you tested in.' },
    { q: 'Is a shelf score a percent correct?',
      a: 'Close. Since August 2015 the shelves report an **equated percent correct**: your percent correct, adjusted slightly so forms of different difficulty compare fairly.' },
    { q: 'Is this my school\'s table?',
      a: 'No. It is a national three-year average published by one school. Your NBME score report comes with NBME\'s current norms, and your clerkship syllabus has the lines it actually uses.' },
  ];
}

export default function ShelfPercentiles({ slug }: { slug: string }) {
  const sh = shelfBySlug(slug)!;
  const url = `https://stepgunner.com/shelf-percentiles/${sh.slug}`;
  const items = faq(sh);
  const others = SHELVES.filter((o) => o.slug !== sh.slug);
  const k0 = sh.tables[0].key;
  // A worked timing example: the score that is the 75th early in the year, read late.
  const ex = scoreFor(k0, 0, 75);
  const exLate = shelfPercentile(k0, ex, 1);
  const toc: [string, string][] = [
    ['table', `Every ${sh.short} shelf score`],
    ['honors', 'The score honors takes'],
    ['timing', 'Why timing matters'],
    ['faq', 'Questions'],
    ['others', 'Other shelves'],
  ];
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: `${sh.name} shelf percentiles`,
      description: sh.description,
      url,
      dateModified: '2026-12-11',
      isBasedOn: SOURCE.url,
      publisher: { '@type': 'Organization', name: 'Step Gunner', url: 'https://stepgunner.com' },
    },
    faqJsonLd(items),
  ];

  return (
    <>
      <PageHead metaTitle={sh.title} metaDesc={sh.description}>
        <link rel="canonical" href={url} />
        <meta property="og:title" content={`${sh.name} shelf percentiles`} />
        <meta property="og:description" content={sh.description} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={url} />
        <meta property="og:image" content="https://stepgunner.com/api/og" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="https://stepgunner.com/api/og" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </PageHead>

      <AppShell campaign={`shelf_${sh.slug.replace(/-/g, '')}`} pageType="tool">
        <ResearchStyles />
        <Hero>
          <ArticleHeader
            category="shelf"
            crumb={[{ href: '/shelf-percentiles', label: 'Shelf percentiles' }]}
            eyebrow="NBME shelf exam"
            title={`${sh.name} shelf percentiles`}
            accent={sh.name}
            dek={`Your NBME ${sh.short} shelf score as a percentile, early or late in the clerkship year, from three years of NBME national data.`}
            meta={[`Updated ${UPDATED}`, SOURCE.short]}
            byline={false}
          />
          <W820>
            <ShelfCalc choices={sh.tables} name={sh.name} />
            <Pitch
              kicker="Step Gunner for iPhone"
              title={`${sh.short} shelf coming up? The cards are already sorted for the rotation.`}
              body={`${sh.questions} ${sh.name} cards, one at a time with the reasoning, and the ones you miss come back until they stick. The app is free on iPhone.`}
              primary={{ store: true, loc: 'result', label: 'Get Step Gunner' }}
              secondary={{ href: sh.guide, label: `How to study for the ${sh.short} shelf`, onClick: () => track('cta_guide', { surface: 'shelf_percentiles', shelf: sh.slug }) }}
            />
          </W820>
        </Hero>

        <ArticleBody toc={toc}>
          <Section id="table" n="" title={`Every ${sh.short} shelf score`}>
            <p className="prs">
              The percentile for every score from 54 or below to 100, for clerkships 1 to 3 and 4 to 6.
              A percentile is the share of first-time takers who scored at or below that score.
            </p>
            {sh.tables.map((t) => (
              <div key={t.key} className="mk isl">
                {sh.tables.length > 1 && <h3 className="sh-sub">{sh.name}, {t.label}</h3>}
                <Table
                  label={`${sh.name} ${sh.tables.length > 1 ? t.label + ' ' : ''}shelf score to percentile`}
                  head={['Score', 'Clerkship 1 to 3', 'Clerkship 4 to 6']}
                  num={[1, 2]}
                  minWidth={320}
                  rows={tableRows(t.key).map(([s, a, b]) => [<b key="s">{s === 54 ? '54 or below' : s}</b>, pctLabel(a), pctLabel(b)])}
                />
              </div>
            ))}
            <p className="rs-fine">Source: <a href={SOURCE.url} rel="noopener">{SOURCE.long}</a>. Clerkships 1 to 3 use quarter 1 norms, 4 to 6 use quarter 3.</p>
          </Section>

          <Section id="honors" n="" title={`The score honors takes on the ${sh.short} shelf`}>
            <p className="prs">
              Every school sets its own lines, so check your clerkship syllabus. Two schools publish
              theirs, and here is what each line works out to on this table.
            </p>
            {sh.tables.map((t) => (
              <div key={t.key} className="mk isl">
                {sh.tables.length > 1 && <h3 className="sh-sub">{sh.name}, {t.label}</h3>}
                <Table
                  label={`Scores for each grade line, ${sh.name}${sh.tables.length > 1 ? ' ' + t.label : ''}`}
                  head={['Line', 'Clerkship 1 to 3', 'Clerkship 4 to 6']}
                  num={[1, 2]}
                  minWidth={360}
                  rows={SCHOOL_LINES.flatMap((l) => [
                    [`${l.name} honors (${l.honors}th)`, String(scoreFor(t.key, 0, l.honors)), String(scoreFor(t.key, 1, l.honors))],
                    [`${l.name} high pass (${l.highPass}th)`, String(scoreFor(t.key, 0, l.highPass)), String(scoreFor(t.key, 1, l.highPass))],
                    [`${l.name} pass (${l.pass}th)`, String(scoreFor(t.key, 0, l.pass)), String(scoreFor(t.key, 1, l.pass))],
                  ])}
                />
              </div>
            ))}
            <p className="rs-fine">
              Lines: <a href={SCHOOL_LINES[0].url} rel="noopener">Texas Tech grading policy, {SCHOOL_LINES[0].year}</a>;{' '}
              <a href={SCHOOL_LINES[1].url} rel="noopener">UTHSC M3 grading cutoffs, {SCHOOL_LINES[1].year}</a>.
            </p>
          </Section>

          <Section id="timing" n="" title="Why timing matters">
            <p className="prs">
              The same score ranks lower later in the year, because the students taking the shelf then
              have more clerkships behind them. On {sh.short}, a <b>{ex}</b> is the {pctLabel(shelfPercentile(k0, ex, 0))} percentile
              in clerkships 1 to 3 and the {pctLabel(exLate)} in clerkships 4 to 6.
            </p>
            <p className="prs">
              That is why NBME publishes norms by quarter, and why this calculator asks when you took it.
              The quarters count from the start of your school&apos;s first rotation for this subject, not
              from the calendar.
            </p>
          </Section>

          <Section id="faq" n="" title="Questions">
            <Faq items={items} />
          </Section>

          <Section id="others" n="" title="Other shelves">
            <div className="mk isl">
              <div className="gjump">
                <Link href="/shelf-percentiles">All shelves</Link>
                {others.map((o) => <Link key={o.slug} href={`/shelf-percentiles/${o.slug}`}>{o.name}</Link>)}
              </div>
            </div>
          </Section>
        </ArticleBody>
      </AppShell>
      <style jsx global>{`
        .mk .sh-sub { font: 700 16px/1.3 var(--f-sans, inherit); margin: 18px 0 8px; }
      `}</style>
    </>
  );
}

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: SHELVES.map((s) => ({ params: { shelf: s.slug } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps = async ({ params }) => {
  const sh = shelfBySlug(String(params?.shelf));
  if (!sh) return { notFound: true };
  return { props: { slug: sh.slug } };
};
