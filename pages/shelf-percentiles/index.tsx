import Link from 'next/link';
import {
  AppShell, ArticleBody, ArticleHeader, Faq, faqJsonLd, Hero, Section, Table,
} from '../../components/app';
import type { FaqItem } from '../../components/app';
import { PageHead, Pitch, ResearchStyles, W820 } from '../../components/app/research';
import ShelfCalc, { CalcChoice } from '../../components/shelf/ShelfCalc';
import { track } from '../../lib/analytics';
import { SCHOOL_LINES, SHELVES, SOURCE, scoreFor } from '../../lib/shelf';

// /shelf-percentiles: every NBME shelf Texas Tech publishes, in one calculator, plus
// the honors scores side by side and a link to each shelf's own page. Danny
// 2026-12-11: "shelf nbme percentiles" was the gap he hit searching himself; US demand
// is 100 to 1K a month for several phrasings (Keyword Planner, plan 1448579981).

const URL = 'https://stepgunner.com/shelf-percentiles';
const TITLE = 'Shelf Exam Percentiles: NBME Shelf Score to Percentile';
const DESC = 'Turn your NBME shelf score into a percentile for Surgery, Medicine, OB/GYN, Pediatrics, Psychiatry and Family Medicine, early or late in the clerkship year.';

const CHOICES: CalcChoice[] = [
  { key: 'surgery', label: 'Surgery' },
  { key: 'im', label: 'Medicine' },
  { key: 'obgyn', label: 'OB/GYN' },
  { key: 'peds', label: 'Pediatrics' },
  { key: 'psych', label: 'Psychiatry' },
  { key: 'fm', label: 'Family Medicine' },
  { key: 'fmccm', label: 'Family Medicine CCM' },
];

const FAQ: FaqItem[] = [
  { q: 'What is a good shelf exam score?',
    a: 'It depends on the shelf and your school. Psychiatry and OB/GYN run high, so the same score ranks lower there than on Surgery or Medicine. Two schools that publish their lines: UTHSC makes the **75th percentile** eligible for honors and Texas Tech uses the **80th**. The table above turns both into a score for each shelf.' },
  { q: 'What percentile do you need for honors on a shelf?',
    a: 'There is no national line. Each school sets its own, usually as a percentile. UTHSC uses the 75th (2025-26) and Texas Tech the 80th (2026-27). An NBME survey of clerkship directors in 2022 found a median minimum score of 80 for honors among those who answered, which NBME says cannot be generalized.' },
  { q: 'Why does it matter when in the year I took the shelf?',
    a: 'Students who test later have done more clerkships, so scores run higher and the same score ranks lower. NBME publishes norms by quarter. This calculator uses quarter 1 for clerkships 1 to 3 and quarter 3 for clerkships 4 to 6, as Texas Tech does.' },
  { q: 'Is a shelf score a percent correct?',
    a: 'Close. Since August 2015 the shelves report an **equated percent correct**: your percent correct, adjusted slightly so forms of different difficulty compare fairly.' },
  { q: 'Why are Neurology and Emergency Medicine missing?',
    a: 'The tables here are the ones Texas Tech publishes from NBME data, and they cover Medicine, Surgery, OB/GYN, Pediatrics, Psychiatry and Family Medicine. We have not found a recent public table for Neurology or Emergency Medicine, so we do not guess.' },
];

export default function ShelfHub() {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Shelf exam percentiles',
      description: DESC,
      url: URL,
      dateModified: '2026-12-11',
      isBasedOn: SOURCE.url,
      publisher: { '@type': 'Organization', name: 'Step Gunner', url: 'https://stepgunner.com' },
    },
    faqJsonLd(FAQ),
  ];
  const rows = SHELVES.flatMap((sh) => sh.tables.map((t) => {
    const nm = sh.tables.length > 1 ? `${sh.name} (${t.label})` : sh.name;
    return [
      <Link key="l" href={`/shelf-percentiles/${sh.slug}`}>{nm}</Link>,
      `${scoreFor(t.key, 0, 75)} / ${scoreFor(t.key, 1, 75)}`,
      `${scoreFor(t.key, 0, 80)} / ${scoreFor(t.key, 1, 80)}`,
    ];
  }));

  return (
    <>
      <PageHead metaTitle={TITLE} metaDesc={DESC}>
        <link rel="canonical" href={URL} />
        <meta property="og:title" content="Shelf exam percentiles" />
        <meta property="og:description" content={DESC} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={URL} />
        <meta property="og:image" content="https://stepgunner.com/api/og" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="https://stepgunner.com/api/og" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </PageHead>

      <AppShell campaign="shelf_percentiles" pageType="tool">
        <ResearchStyles />
        <Hero>
          <ArticleHeader
            category="shelf"
            eyebrow="NBME shelf exams"
            title="Shelf exam percentiles"
            accent="percentiles"
            dek="Your NBME shelf score as a percentile, early or late in the clerkship year, from three years of NBME national data."
            meta={['Updated December 2026', SOURCE.short]}
            byline={false}
          />
          <W820>
            <ShelfCalc choices={CHOICES} />
            <Pitch
              kicker="Step Gunner for iPhone"
              title="Shelf coming up? Every card is already sorted by rotation."
              body="Pick the rotation and study only what that shelf tests, one card at a time with the reasoning. The ones you miss come back until they stick. The app is free on iPhone."
              primary={{ store: true, loc: 'result', label: 'Get Step Gunner' }}
              secondary={{ href: '/guides', label: 'Shelf study guides', onClick: () => track('cta_guide', { surface: 'shelf_percentiles', shelf: 'hub' }) }}
            />
          </W820>
        </Hero>

        <ArticleBody toc={[['honors', 'Honors scores, every shelf'], ['faq', 'Questions'], ['shelves', 'Each shelf']]}>
          <Section id="honors" n="" title="The score for honors, every shelf">
            <p className="prs">
              The score that reaches each school&apos;s honors line, for clerkships 1 to 3 and then 4 to 6.
              Your school&apos;s lines may differ; check your clerkship syllabus.
            </p>
            <div className="mk isl">
              <Table
                label="Score needed for the 75th and 80th percentile on each shelf"
                head={['Shelf', `${SCHOOL_LINES[1].name} honors, 75th`, `${SCHOOL_LINES[0].name} honors, 80th`]}
                num={[1, 2]}
                minWidth={360}
                rows={rows}
              />
            </div>
            <p className="rs-fine">
              Each cell is clerkships 1 to 3 / 4 to 6. Source: <a href={SOURCE.url} rel="noopener">{SOURCE.long}</a>.
              Lines: <a href={SCHOOL_LINES[0].url} rel="noopener">Texas Tech, {SCHOOL_LINES[0].year}</a>;{' '}
              <a href={SCHOOL_LINES[1].url} rel="noopener">UTHSC, {SCHOOL_LINES[1].year}</a>.
            </p>
          </Section>

          <Section id="faq" n="" title="Questions">
            <Faq items={FAQ} />
          </Section>

          <Section id="shelves" n="" title="Each shelf">
            <div className="mk isl">
              <div className="gjump">
                {SHELVES.map((sh) => <Link key={sh.slug} href={`/shelf-percentiles/${sh.slug}`}>{sh.name}</Link>)}
              </div>
            </div>
          </Section>
        </ArticleBody>
      </AppShell>
    </>
  );
}
